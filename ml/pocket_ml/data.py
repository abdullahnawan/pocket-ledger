"""Load synthetic labeled CSV used by training / evaluation scripts."""

from __future__ import annotations

import csv
import random
from pathlib import Path
from typing import TypedDict


class LabeledRow(TypedDict):
    merchant_raw: str
    merchant_clean: str
    category: str
    amount_cents: int
    occurred_on: str


def synthetic_csv_path() -> Path:
    root = Path(__file__).resolve().parent.parent
    return root / "data" / "synthetic" / "labeled_transactions.csv"


def load_labeled_csv(path: Path | None = None) -> list[LabeledRow]:
    csv_path = path or synthetic_csv_path()
    rows: list[LabeledRow] = []
    with csv_path.open(encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            rows.append(
                {
                    "merchant_raw": row["merchant_raw"],
                    "merchant_clean": row["merchant_clean"],
                    "category": row["category"],
                    "amount_cents": int(row["amount_cents"]),
                    "occurred_on": row["occurred_on"],
                }
            )
    return rows


def train_test_split(
    rows: list[LabeledRow],
    *,
    test_ratio: float = 0.25,
    seed: int = 42,
) -> tuple[list[LabeledRow], list[LabeledRow]]:
    if not 0.0 < test_ratio < 1.0:
        raise ValueError("test_ratio must be between 0 and 1")
    shuffled = list(rows)
    rng = random.Random(seed)
    rng.shuffle(shuffled)
    cut = max(1, int(len(shuffled) * (1.0 - test_ratio)))
    if cut >= len(shuffled):
        cut = len(shuffled) - 1
    return shuffled[:cut], shuffled[cut:]
