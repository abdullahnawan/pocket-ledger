"""Hand-tuned synthetic labeled transactions with messy bank-style merchants."""

from __future__ import annotations

import csv
import random
from datetime import date, timedelta
from pathlib import Path
from typing import TypedDict

CATEGORIES: tuple[str, ...] = (
    "Food",
    "Transport",
    "Groceries",
    "Shopping",
    "Entertainment",
    "Bills",
    "Health",
    "Other",
)

# Canonical merchant → (category, typical amount cents range inclusive)
_MERCHANTS: dict[str, tuple[str, tuple[int, int]]] = {
    "tim hortons": ("Food", (250, 1200)),
    "starbucks": ("Food", (400, 1500)),
    "mcdonalds": ("Food", (800, 2500)),
    "uber": ("Transport", (800, 4500)),
    "uber eats": ("Food", (1500, 5500)),
    "lyft": ("Transport", (900, 4000)),
    "presto": ("Transport", (350, 2000)),
    "loblaws": ("Groceries", (2000, 18000)),
    "no frills": ("Groceries", (1500, 12000)),
    "metro": ("Groceries", (1800, 15000)),
    "amazon": ("Shopping", (999, 25000)),
    "walmart": ("Shopping", (1500, 20000)),
    "indigo": ("Shopping", (1200, 8000)),
    "cineplex": ("Entertainment", (1500, 6000)),
    "spotify": ("Entertainment", (1099, 1699)),
    "netflix": ("Entertainment", (1599, 2299)),
    "rogers": ("Bills", (5000, 15000)),
    "bell": ("Bills", (4500, 14000)),
    "shoppers drug mart": ("Health", (800, 9000)),
    "rexall": ("Health", (700, 7000)),
}

_PROCESSOR_PREFIXES: tuple[str, ...] = (
    "SQ *",
    "SQ*",
    "TST*",
    "TST *",
    "PAYPAL *",
    "PP*",
)

_CITIES: tuple[str, ...] = (
    "TORONTO",
    "VANCOUVER",
    "CALGARY",
    "MONTREAL",
    "OTTAWA",
    "MISSISSAUGA",
)


class LabeledTransaction(TypedDict):
    occurred_on: str
    amount_cents: int
    merchant_raw: str
    merchant_clean: str
    category: str


def _messy_raw(clean: str, rng: random.Random) -> str:
    """Apply bank-export noise to a clean merchant name."""
    name = clean
    style = rng.choice(["upper", "title", "lower", "mixed"])
    if style == "upper":
        name = name.upper()
    elif style == "title":
        name = name.title()
    elif style == "lower":
        name = name.lower()
    else:
        name = "".join(c.upper() if rng.random() < 0.4 else c for c in name)

    if rng.random() < 0.55:
        name = f"{rng.choice(_PROCESSOR_PREFIXES)}{name}"

    if rng.random() < 0.5:
        name = f"{name} #{rng.randint(1, 9999):04d}"

    if rng.random() < 0.4:
        name = f"{name} {rng.choice(_CITIES)} ON"

    if rng.random() < 0.25:
        name = f"  {name}  "

    if rng.random() < 0.2:
        name = name.replace(" ", "  ")

    return name


def generate_labeled_transactions(
    *,
    n: int = 200,
    seed: int = 0,
    start: date | None = None,
) -> list[LabeledTransaction]:
    """Return `n` labeled rows with messy merchant_raw and clean labels."""
    if n < 0:
        raise ValueError("n must be >= 0")

    rng = random.Random(seed)
    start_date = start or date(2026, 1, 1)
    merchants = list(_MERCHANTS.items())
    rows: list[LabeledTransaction] = []

    for i in range(n):
        clean, (category, (lo, hi)) = rng.choice(merchants)
        amount = rng.randint(lo, hi)
        # Occasional refunds / income-like negatives (~5%)
        if rng.random() < 0.05:
            amount = -abs(amount)
        occurred = start_date + timedelta(days=rng.randint(0, 300) + (i % 7))
        rows.append(
            {
                "occurred_on": occurred.isoformat(),
                "amount_cents": amount,
                "merchant_raw": _messy_raw(clean, rng),
                "merchant_clean": clean,
                "category": category,
            }
        )

    return rows


def write_synthetic_csv(rows: list[LabeledTransaction], path: Path | str) -> None:
    """Write labeled transactions as CSV (committed fixture format)."""
    out = Path(path)
    out.parent.mkdir(parents=True, exist_ok=True)
    fieldnames = [
        "merchant_raw",
        "merchant_clean",
        "category",
        "amount_cents",
        "occurred_on",
    ]
    with out.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            writer.writerow({k: row[k] for k in fieldnames})


def default_output_path() -> Path:
    root = Path(__file__).resolve().parent.parent
    return root / "data" / "synthetic" / "labeled_transactions.csv"


def main() -> None:
    rows = generate_labeled_transactions(n=500, seed=20261210)
    path = default_output_path()
    write_synthetic_csv(rows, path)
    print(f"Wrote {len(rows)} rows to {path}")


if __name__ == "__main__":
    main()
