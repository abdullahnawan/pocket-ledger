from pocket_ml.metrics import accuracy, macro_f1


def test_accuracy_and_macro_f1_perfect():
    y = ["Food", "Bills", "Food"]
    assert accuracy(y, y) == 1.0
    assert macro_f1(y, y) == 1.0


def test_accuracy_partial():
    assert accuracy(["a", "b"], ["a", "a"]) == 0.5
