"""TF-IDF char n-grams + amount buckets → multinomial logistic regression."""

from __future__ import annotations

import math
from typing import Any

import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import LabelEncoder

from pocket_ml.data import LabeledRow

AMOUNT_BUCKET_EDGES_CENTS = [0, 500, 1000, 2500, 5000, 10000, 25000, 100000]


def amount_bucket_index(amount_cents: int, edges: list[int] | None = None) -> int:
    """Return bucket index for |amount|; last edge is an open upper bound."""
    edges = edges or AMOUNT_BUCKET_EDGES_CENTS
    value = abs(int(amount_cents))
    for i in range(len(edges) - 1):
        if edges[i] <= value < edges[i + 1]:
            return i
    return len(edges) - 2


def char_wb_ngrams(text: str, ngram_range: tuple[int, int]) -> list[str]:
    """Match sklearn TfidfVectorizer(analyzer='char_wb') tokenization."""
    lo, hi = ngram_range
    grams: list[str] = []
    for word in text.lower().split():
        padded = f" {word} "
        length = len(padded)
        for n in range(lo, hi + 1):
            if length < n:
                continue
            grams.extend(padded[i : i + n] for i in range(length - n + 1))
    return grams


def tfidf_vector_from_export(text: str, payload: dict[str, Any]) -> list[float]:
    """Build the TF-IDF slice of the feature vector using exported vocab/idf."""
    vocab: dict[str, int] = payload["vocabulary"]
    idf: list[float] = payload["idf"]
    ngram_range = (int(payload["ngram_range"][0]), int(payload["ngram_range"][1]))
    counts: dict[int, float] = {}
    for gram in char_wb_ngrams(text, ngram_range):
        idx = vocab.get(gram)
        if idx is None:
            continue
        counts[idx] = counts.get(idx, 0.0) + 1.0

    values = [0.0] * len(idf)
    for idx, tf in counts.items():
        values[idx] = tf * idf[idx]

    norm = math.sqrt(sum(v * v for v in values))
    if norm > 0:
        values = [v / norm for v in values]
    return values


def feature_vector_from_export(
    merchant_clean: str, amount_cents: int, payload: dict[str, Any]
) -> list[float]:
    text_vec = tfidf_vector_from_export(merchant_clean, payload)
    edges: list[int] = payload["amount_edges"]
    amount_vec = [0.0] * (len(edges) - 1)
    amount_vec[amount_bucket_index(amount_cents, edges)] = 1.0
    return text_vec + amount_vec


def predict_proba_from_export(
    merchant_clean: str, amount_cents: int, payload: dict[str, Any]
) -> list[float]:
    x = feature_vector_from_export(merchant_clean, amount_cents, payload)
    coef: list[list[float]] = payload["coef"]
    intercept: list[float] = payload["intercept"]
    logits = [
        intercept[c] + sum(coef[c][j] * x[j] for j in range(len(x))) for c in range(len(coef))
    ]
    peak = max(logits)
    exps = [math.exp(v - peak) for v in logits]
    total = sum(exps)
    return [e / total for e in exps]


def predict_from_export(merchant_clean: str, amount_cents: int, payload: dict[str, Any]) -> str:
    probs = predict_proba_from_export(merchant_clean, amount_cents, payload)
    classes: list[str] = payload["classes"]
    return classes[max(range(len(probs)), key=lambda i: probs[i])]


class TfidfCategorizer:
    def __init__(
        self,
        *,
        ngram_range: tuple[int, int] = (3, 5),
        amount_edges: list[int] | None = None,
        max_features: int = 4000,
        random_state: int = 42,
    ) -> None:
        self.ngram_range = ngram_range
        self.amount_edges = list(amount_edges or AMOUNT_BUCKET_EDGES_CENTS)
        self.max_features = max_features
        self.random_state = random_state
        self._vectorizer: TfidfVectorizer | None = None
        self._clf: LogisticRegression | None = None
        self._label_encoder: LabelEncoder | None = None
        self._payload: dict[str, Any] | None = None

    def fit(self, rows: list[LabeledRow]) -> TfidfCategorizer:
        texts = [r["merchant_clean"] for r in rows]
        amounts = [abs(r["amount_cents"]) for r in rows]
        labels = [r["category"] for r in rows]

        self._label_encoder = LabelEncoder()
        y = self._label_encoder.fit_transform(labels)

        self._vectorizer = TfidfVectorizer(
            analyzer="char_wb",
            ngram_range=self.ngram_range,
            max_features=self.max_features,
            lowercase=True,
            min_df=1,
        )
        x_text = self._vectorizer.fit_transform(texts).toarray()
        x_amt = np.vstack(
            [
                _amount_one_hot(a, self.amount_edges)
                for a in amounts
            ]
        )
        x = np.hstack([x_text, x_amt])

        self._clf = LogisticRegression(
            max_iter=1000,
            solver="lbfgs",
            random_state=self.random_state,
        )
        self._clf.fit(x, y)
        self._payload = self._build_export()
        return self

    def predict_batch(self, merchants: list[str], amounts_cents: list[int]) -> list[str]:
        assert self._payload is not None
        return [
            predict_from_export(m, a, self._payload)
            for m, a in zip(merchants, amounts_cents, strict=True)
        ]

    def predict_proba_batch(
        self, merchants: list[str], amounts_cents: list[int]
    ) -> list[list[float]]:
        assert self._payload is not None
        return [
            predict_proba_from_export(m, a, self._payload)
            for m, a in zip(merchants, amounts_cents, strict=True)
        ]

    def export(self) -> dict[str, Any]:
        if self._payload is None:
            raise RuntimeError("Model is not fitted")
        return self._payload

    @classmethod
    def from_export(cls, payload: dict[str, Any]) -> TfidfCategorizer:
        model = cls(
            ngram_range=(int(payload["ngram_range"][0]), int(payload["ngram_range"][1])),
            amount_edges=list(payload["amount_edges"]),
            max_features=int(payload.get("max_features", 4000)),
        )
        model._payload = payload
        return model

    def _build_export(self) -> dict[str, Any]:
        assert self._vectorizer is not None
        assert self._clf is not None
        assert self._label_encoder is not None
        vocab = {k: int(v) for k, v in self._vectorizer.vocabulary_.items()}
        return {
            "version": 1,
            "model": "tfidf_char_wb_logreg",
            "ngram_range": list(self.ngram_range),
            "analyzer": "char_wb",
            "max_features": self.max_features,
            "amount_edges": self.amount_edges,
            "classes": [str(c) for c in self._label_encoder.classes_],
            "vocabulary": vocab,
            "idf": [float(x) for x in self._vectorizer.idf_],
            "coef": self._clf.coef_.tolist(),
            "intercept": self._clf.intercept_.tolist(),
        }


def _amount_one_hot(amount_cents: int, edges: list[int]) -> np.ndarray:
    n = len(edges) - 1
    vec = np.zeros(n, dtype=np.float64)
    vec[amount_bucket_index(amount_cents, edges)] = 1.0
    return vec
