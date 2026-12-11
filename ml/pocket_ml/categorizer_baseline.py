"""Baseline categorizer: per-merchant history, then keyword rules, else Other."""

from __future__ import annotations

from collections import Counter, defaultdict
from collections.abc import Iterable, Mapping

DEFAULT_CATEGORY = "Other"

# Longer phrases first so "uber eats" wins over "uber".
KEYWORD_RULES: tuple[tuple[str, str], ...] = (
    ("uber eats", "Food"),
    ("tim hortons", "Food"),
    ("starbucks", "Food"),
    ("mcdonalds", "Food"),
    ("mcdonald", "Food"),
    ("shoppers drug mart", "Health"),
    ("no frills", "Groceries"),
    ("loblaws", "Groceries"),
    ("metro", "Groceries"),
    ("rexall", "Health"),
    ("cineplex", "Entertainment"),
    ("spotify", "Entertainment"),
    ("netflix", "Entertainment"),
    ("walmart", "Shopping"),
    ("amazon", "Shopping"),
    ("indigo", "Shopping"),
    ("presto", "Transport"),
    ("uber", "Transport"),
    ("lyft", "Transport"),
    ("rogers", "Bills"),
    ("bell", "Bills"),
    ("coffee", "Food"),
    ("cafe", "Food"),
    ("restaurant", "Food"),
    ("pharmacy", "Health"),
    ("transit", "Transport"),
    ("grocery", "Groceries"),
)


class BaselineCategorizer:
    """Most-frequent category per merchant_clean, with keyword fallback."""

    def __init__(self) -> None:
        self._history: dict[str, str] = {}

    def fit(self, rows: Iterable[Mapping[str, str]]) -> BaselineCategorizer:
        counts: dict[str, Counter[str]] = defaultdict(Counter)
        for row in rows:
            merchant = (row.get("merchant_clean") or "").strip().lower()
            category = (row.get("category") or "").strip()
            if not merchant or not category:
                continue
            counts[merchant][category] += 1
        self._history = {
            merchant: counter.most_common(1)[0][0] for merchant, counter in counts.items()
        }
        return self

    def predict(self, merchant_clean: str) -> str:
        key = (merchant_clean or "").strip().lower()
        if not key:
            return DEFAULT_CATEGORY
        if key in self._history:
            return self._history[key]
        for needle, category in KEYWORD_RULES:
            if needle in key:
                return category
        return DEFAULT_CATEGORY

    def predict_batch(self, merchants: Iterable[str]) -> list[str]:
        return [self.predict(m) for m in merchants]
