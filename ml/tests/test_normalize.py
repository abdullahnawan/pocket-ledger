"""Merchant normalizer: strip processor prefixes, store #s, locations, casing."""

import pytest

from pocket_ml.normalize import normalize_merchant


@pytest.mark.parametrize(
    ("raw", "expected"),
    [
        ("SQ *TIM HORTONS #1234 TORONTO ON", "tim hortons"),
        ("TST*STARBUCKS VANCOUVER ON", "starbucks"),
        ("TST *McDonalds #0088", "mcdonalds"),
        ("SQ*UBER EATS CALGARY ON", "uber eats"),
        ("PAYPAL *SPOTIFY", "spotify"),
        ("PP*NETFLIX", "netflix"),
        ("  Loblaws  #4521  Mississauga ON  ", "loblaws"),
        ("SHOPPERS DRUG MART #991 TORONTO ON", "shoppers drug mart"),
        ("Amazon.ca", "amazon"),
        ("AMAZON.CA #AB12CD", "amazon"),
        ("tim hortons", "tim hortons"),
        ("", ""),
        ("   ", ""),
    ],
)
def test_normalize_merchant_cases(raw: str, expected: str) -> None:
    assert normalize_merchant(raw) == expected


def test_normalize_is_idempotent() -> None:
    raw = "SQ *TIM HORTONS #1234 TORONTO ON"
    once = normalize_merchant(raw)
    assert normalize_merchant(once) == once


def test_normalize_preserves_multi_word_brands() -> None:
    assert normalize_merchant("SQ *NO FRILLS #12 OTTAWA ON") == "no frills"
    assert normalize_merchant("TST*SHOPPERS DRUG MART") == "shoppers drug mart"
