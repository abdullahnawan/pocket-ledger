"""Export shared normalize parity cases for the TypeScript Jest suite."""

from __future__ import annotations

import csv
import json
from pathlib import Path

from pocket_ml.normalize import normalize_merchant

ROOT = Path(__file__).resolve().parents[2]
SYNTHETIC = Path(__file__).resolve().parents[1] / "data" / "synthetic" / "labeled_transactions.csv"
OUT = ROOT / "src" / "ml" / "__fixtures__" / "normalize_parity.json"

SEED_CASES = [
    "SQ *TIM HORTONS #1234 TORONTO ON",
    "TST*STARBUCKS VANCOUVER ON",
    "TST *McDonalds #0088",
    "SQ*UBER EATS CALGARY ON",
    "PAYPAL *SPOTIFY",
    "PP*NETFLIX",
    "  Loblaws  #4521  Mississauga ON  ",
    "SHOPPERS DRUG MART #991 TORONTO ON",
    "Amazon.ca",
    "AMAZON.CA #AB12CD",
    "tim hortons",
    "",
    "   ",
    "SQ *NO FRILLS #12 OTTAWA ON",
    "TST*SHOPPERS DRUG MART",
]


def main() -> None:
    cases = list(SEED_CASES)
    seen = set(SEED_CASES)
    with SYNTHETIC.open(encoding="utf-8") as fh:
        for row in csv.DictReader(fh):
            raw = row["merchant_raw"]
            if raw in seen:
                continue
            cases.append(raw)
            seen.add(raw)
            if len(cases) >= 80:
                break

    out = [{"merchant_raw": c, "merchant_clean": normalize_merchant(c)} for c in cases]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(out, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {len(out)} cases to {OUT}")


if __name__ == "__main__":
    main()
