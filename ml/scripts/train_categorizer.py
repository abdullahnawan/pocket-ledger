"""Train TF-IDF + logreg categorizer; write eval report + app model JSON."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

from pocket_ml.categorizer_baseline import BaselineCategorizer
from pocket_ml.categorizer_tfidf import TfidfCategorizer
from pocket_ml.data import load_labeled_csv, train_test_split
from pocket_ml.metrics import (
    accuracy,
    confusion_counts,
    label_distribution,
    macro_f1,
    per_class_precision_recall,
)

ML_ROOT = Path(__file__).resolve().parents[1]
REPORTS = ML_ROOT / "reports"
APP_MODEL = ML_ROOT.parent / "src" / "ml" / "models" / "categorizer.json"
PARITY = ML_ROOT.parent / "src" / "ml" / "__fixtures__" / "categorizer_parity.json"


def _eval(y_true: list[str], y_pred: list[str]) -> dict:
    return {
        "accuracy": round(accuracy(y_true, y_pred), 6),
        "macro_f1": round(macro_f1(y_true, y_pred), 6),
        "per_class": per_class_precision_recall(y_true, y_pred),
        "confusion": confusion_counts(y_true, y_pred),
    }


def main() -> None:
    rows = load_labeled_csv()
    train, test = train_test_split(rows, test_ratio=0.25, seed=42)
    merchants = [r["merchant_clean"] for r in test]
    amounts = [abs(r["amount_cents"]) for r in test]
    y_true = [r["category"] for r in test]

    baseline = BaselineCategorizer().fit(train)
    baseline_pred = baseline.predict_batch(merchants)

    model = TfidfCategorizer().fit(train)
    model_pred = model.predict_batch(merchants, amounts)

    report = {
        "model": "tfidf_char_wb_logreg",
        "evaluated_at": datetime.now(UTC).isoformat(),
        "dataset": {
            "path": "ml/data/synthetic/labeled_transactions.csv",
            "n_total": len(rows),
            "n_train": len(train),
            "n_test": len(test),
            "seed": 42,
            "test_ratio": 0.25,
            "label_distribution_test": label_distribution(y_true),
            "note": (
                "Synthetic merchants map nearly 1:1 to categories; "
                "scores are upper bounds, not real-world performance."
            ),
        },
        "baseline": _eval(y_true, baseline_pred),
        "tfidf_logreg": _eval(y_true, model_pred),
    }

    REPORTS.mkdir(parents=True, exist_ok=True)
    report_path = REPORTS / "categorizer_tfidf.json"
    report_path.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")

    # Ship model trained on all synthetic rows for the app.
    shipped = TfidfCategorizer().fit(rows)
    payload = shipped.export()
    APP_MODEL.parent.mkdir(parents=True, exist_ok=True)
    APP_MODEL.write_text(json.dumps(payload) + "\n", encoding="utf-8")

    parity_rows = [
        {
            "merchant_clean": r["merchant_clean"],
            "amount_cents": abs(r["amount_cents"]),
            "category": predict_label,
            "proba": proba,
        }
        for r, predict_label, proba in zip(
            rows[:60],
            shipped.predict_batch(
                [r["merchant_clean"] for r in rows[:60]],
                [abs(r["amount_cents"]) for r in rows[:60]],
            ),
            shipped.predict_proba_batch(
                [r["merchant_clean"] for r in rows[:60]],
                [abs(r["amount_cents"]) for r in rows[:60]],
            ),
            strict=True,
        )
    ]
    PARITY.parent.mkdir(parents=True, exist_ok=True)
    PARITY.write_text(json.dumps(parity_rows, indent=2) + "\n", encoding="utf-8")

    print(
        f"baseline macro_f1={report['baseline']['macro_f1']:.4f} "
        f"tfidf macro_f1={report['tfidf_logreg']['macro_f1']:.4f}"
    )
    print(f"Wrote {report_path}")
    print(f"Wrote {APP_MODEL}")
    print(f"Wrote {PARITY}")


if __name__ == "__main__":
    main()
