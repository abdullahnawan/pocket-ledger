from pathlib import Path

from pocket_ml.synthetic import (
    CATEGORIES,
    generate_labeled_transactions,
    write_synthetic_csv,
)


def test_generate_returns_requested_count_and_schema():
    rows = generate_labeled_transactions(n=50, seed=7)
    assert len(rows) == 50
    required = {
        "occurred_on",
        "amount_cents",
        "merchant_raw",
        "merchant_clean",
        "category",
    }
    for row in rows:
        assert required <= set(row.keys())
        assert row["category"] in CATEGORIES
        assert isinstance(row["amount_cents"], int)
        assert row["amount_cents"] != 0
        assert row["merchant_raw"].strip()
        assert row["merchant_clean"].strip()
        assert len(row["occurred_on"]) == 10  # YYYY-MM-DD


def test_generate_is_deterministic_with_seed():
    a = generate_labeled_transactions(n=20, seed=42)
    b = generate_labeled_transactions(n=20, seed=42)
    assert a == b
    c = generate_labeled_transactions(n=20, seed=43)
    assert a != c


def test_messy_descriptions_include_bank_style_noise():
    rows = generate_labeled_transactions(n=200, seed=1)
    raws = [r["merchant_raw"] for r in rows]
    joined = "\n".join(raws)
    assert any(p in joined for p in ("SQ *", "TST*", "SQ*", "TST *"))
    assert any(ch.isdigit() for ch in joined)  # store numbers / locations
    # Clean name should be simpler than at least some raw strings
    assert any(r["merchant_raw"].upper() != r["merchant_clean"].upper() for r in rows)


def test_write_synthetic_csv(tmp_path: Path):
    out = tmp_path / "synthetic_labeled.csv"
    rows = generate_labeled_transactions(n=10, seed=2)
    write_synthetic_csv(rows, out)
    text = out.read_text(encoding="utf-8")
    assert "merchant_raw,merchant_clean,category,amount_cents,occurred_on" in text.splitlines()[0]
    assert len(text.splitlines()) == 11
