from pocket_ml.categorizer_baseline import BaselineCategorizer
from pocket_ml.normalize import normalize_merchant


def test_keyword_rules_on_unseen_merchants():
    model = BaselineCategorizer()
    model.fit([])  # no history
    assert model.predict(normalize_merchant("SQ *TIM HORTONS #1")) == "Food"
    assert model.predict("uber") == "Transport"
    assert model.predict("loblaws") == "Groceries"
    assert model.predict("spotify") == "Entertainment"
    assert model.predict("rogers") == "Bills"
    assert model.predict("shoppers drug mart") == "Health"
    assert model.predict("unknown shop xyz") == "Other"


def test_merchant_history_overrides_keywords():
    model = BaselineCategorizer()
    model.fit(
        [
            {"merchant_clean": "amazon", "category": "Groceries"},
            {"merchant_clean": "amazon", "category": "Groceries"},
            {"merchant_clean": "amazon", "category": "Shopping"},
        ]
    )
    # History majority: Groceries beats keyword Shopping
    assert model.predict("amazon") == "Groceries"


def test_predict_batch_matches_predict():
    model = BaselineCategorizer()
    model.fit([{"merchant_clean": "lyft", "category": "Transport"}])
    merchants = ["lyft", "starbucks", "weird place"]
    assert model.predict_batch(merchants) == [model.predict(m) for m in merchants]
