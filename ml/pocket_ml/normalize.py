"""Normalize messy bank merchant strings to a clean lowercase label."""

from __future__ import annotations

import re

# Payment processors / card network prefixes common on Canadian exports.
_PROCESSOR_PREFIX = re.compile(
    r"^(?:"
    r"sq\s*\*|sq\*|"
    r"tst\s*\*|tst\*|"
    r"paypal\s*\*|pp\s*\*"
    r")\s*",
    re.IGNORECASE,
)

# Store / terminal numbers: "#1234", "#AB12CD"
_STORE_NUMBER = re.compile(r"#\s*[A-Za-z0-9]+\b")

# Trailing Canadian city + optional province (and lone province tokens).
_PROVINCES = (
    "on",
    "bc",
    "ab",
    "qc",
    "mb",
    "sk",
    "ns",
    "nb",
    "nl",
    "pe",
    "yt",
    "nt",
    "nu",
)
_CITIES = (
    "toronto",
    "vancouver",
    "calgary",
    "montreal",
    "ottawa",
    "mississauga",
    "edmonton",
    "winnipeg",
    "halifax",
    "victoria",
    "hamilton",
    "london",
    "brampton",
    "surrey",
    "burnaby",
)
_LOCATION_TAIL = re.compile(
    rf"(?:\s+(?:{'|'.join(_CITIES)}))?(?:\s+(?:{'|'.join(_PROVINCES)}))?\s*$",
    re.IGNORECASE,
)

# Common e-commerce TLDs glued to the brand (amazon.ca → amazon).
_DOMAIN_SUFFIX = re.compile(r"\.(?:ca|com|net|org|co\.uk)\b", re.IGNORECASE)

_MULTI_SPACE = re.compile(r"\s+")


def normalize_merchant(raw: str) -> str:
    """Return a lowercase cleaned merchant suitable for categorizer features."""
    text = raw.strip()
    if not text:
        return ""

    text = text.lower()
    text = _PROCESSOR_PREFIX.sub("", text)
    text = _DOMAIN_SUFFIX.sub("", text)
    text = _STORE_NUMBER.sub(" ", text)
    text = _LOCATION_TAIL.sub("", text)
    # Second pass: province-only or city-only leftovers after # strip.
    text = _LOCATION_TAIL.sub("", text)
    text = _MULTI_SPACE.sub(" ", text).strip()
    return text
