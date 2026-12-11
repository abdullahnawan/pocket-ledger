"""Export accept/correct category labels from Supabase for retraining.

Output is git-ignored (ml/data/raw/). Requires SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY.
"""

from __future__ import annotations

import csv
import os
import sys
from pathlib import Path
from urllib.request import Request, urlopen

OUT = Path(__file__).resolve().parents[1] / "data" / "raw" / "accept_correct_labels.csv"


def main() -> None:
    url = os.environ.get("SUPABASE_URL", "").rstrip("/")
    key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")
    if not url or not key:
        print(
            "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY to export labels.",
            file=sys.stderr,
        )
        sys.exit(1)

    endpoint = (
        f"{url}/rest/v1/transactions"
        "?select=id,occurred_on,amount_cents,merchant_raw,merchant_clean,"
        "category_id,category_source,model_suggested_category_id,model_confidence"
        "&category_source=in.(user,model)"
        "&order=created_at.desc"
        "&limit=5000"
    )
    req = Request(
        endpoint,
        headers={
            "apikey": key,
            "Authorization": f"Bearer {key}",
            "Accept": "application/json",
        },
    )
    with urlopen(req, timeout=60) as resp:  # noqa: S310 — URL from env, not user input
        import json

        rows = json.loads(resp.read().decode("utf-8"))

    OUT.parent.mkdir(parents=True, exist_ok=True)
    if not rows:
        OUT.write_text(
            "id,occurred_on,amount_cents,merchant_raw,merchant_clean,"
            "category_id,category_source,model_suggested_category_id,model_confidence\n",
            encoding="utf-8",
        )
        print(f"No rows; wrote empty CSV to {OUT}")
        return

    fieldnames = list(rows[0].keys())
    with OUT.open("w", encoding="utf-8", newline="") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        writer.writerows(rows)
    print(f"Wrote {len(rows)} rows to {OUT}")


if __name__ == "__main__":
    main()
