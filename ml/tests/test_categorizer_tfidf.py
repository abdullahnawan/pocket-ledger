import pytest

pytest.importorskip("sklearn")

from pocket_ml.categorizer_tfidf import TfidfCategorizer, amount_bucket_index
from pocket_ml.data import load_labeled_csv, train_test_split


def test_amount_bucket_index_edges():
    assert amount_bucket_index(100, [0, 500, 1000, 10_000]) == 0
    assert amount_bucket_index(500, [0, 500, 1000, 10_000]) == 1
    assert amount_bucket_index(99999, [0, 500, 1000, 10_000]) == 2


def test_tfidf_fits_and_predicts_on_synthetic():
    rows = load_labeled_csv()
    train, test = train_test_split(rows, test_ratio=0.25, seed=0)
    model = TfidfCategorizer().fit(train)
    preds = model.predict_batch(
        [r["merchant_clean"] for r in test],
        [abs(r["amount_cents"]) for r in test],
    )
    assert len(preds) == len(test)
    assert all(isinstance(p, str) and p for p in preds)
    # Synthetic merchants are separable; expect strong accuracy
    correct = sum(1 for p, r in zip(preds, test, strict=True) if p == r["category"])
    assert correct / len(test) >= 0.9


def test_export_roundtrip_predict():
    rows = load_labeled_csv()[:120]
    model = TfidfCategorizer().fit(rows)
    exported = model.export()
    restored = TfidfCategorizer.from_export(exported)
    merchants = [r["merchant_clean"] for r in rows[:20]]
    amounts = [abs(r["amount_cents"]) for r in rows[:20]]
    assert restored.predict_batch(merchants, amounts) == model.predict_batch(merchants, amounts)
