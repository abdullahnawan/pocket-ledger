"""Evaluate baseline categorizer; write ml/reports/categorizer_baseline.json."""

from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

from pocket_ml.categorizer_baseline import BaselineCategorizer
from pocket_ml.data import load_labeled_csv, train_test_split
from pocket_ml.metrics import (
    accuracy,
    confusion_counts,
    label_distribution,
    macro_f1,
    per_class_precision_recall,
)

REPORTS = Path(__file__).resolve().parents[1] / "reports"


def main() -> None:
    rows = load_labeled_csv()
    train, test = train_test_split(rows, test_ratio=0.25, seed=42)
    model = BaselineCategorizer().fit(train)
    y_true = [r["category"] for r in test]
    y_pred = model.predict_batch([r["merchant_clean"] for r in test])

    report = {
        "model": "baseline_keyword_history",
        "evaluated_at": datetime.now(UTC).isoformat(),
        "dataset": {
            "path": "ml/data/synthetic/labeled_transactions.csv",
            "n_total": len(rows),
            "n_train": len(train),
            "n_test": len(test),
            "seed": 42,
            "test_ratio": 0.25,
            "label_distribution_test": label_distribution(y_true),
        },
        "metrics": {
            "accuracy": round(accuracy(y_true, y_pred), 6),
            "macro_f1": round(macro_f1(y_true, y_pred), 6),
            "per_class": per_class_precision_recall(y_true, y_pred),
        },
        "confusion": confusion_counts(y_true, y_pred),
    }

    REPORTS.mkdir(parents=True, exist_ok=True)
    out = REPORTS / "categorizer_baseline.json"
    out.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(
        f"Wrote {out} accuracy={report['metrics']['accuracy']:.4f} "
        f"macro_f1={report['metrics']['macro_f1']:.4f}"
    )


if __name__ == "__main__":
    main()
