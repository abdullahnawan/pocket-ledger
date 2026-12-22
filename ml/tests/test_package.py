"""Smoke tests for the pocket_ml package layout."""

from importlib.metadata import version


def test_pocket_ml_is_importable():
    import pocket_ml

    assert pocket_ml.__version__ == "0.1.0"


def test_pocket_ml_package_metadata():
    assert version("pocket-ml") == "0.1.0"
