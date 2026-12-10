# pocket-ml

Offline training and evaluation for Pocket Ledger. Inference runs on the phone
in TypeScript (`src/ml/`); nothing here is shipped inside the Expo app.

## Setup

```bash
cd ml
python -m venv .venv
# Windows: .venv\Scripts\activate
# macOS/Linux: source .venv/bin/activate
pip install -e ".[dev]"
# Later (training scripts): pip install -e ".[dev,train]"
```

## Commands

```bash
pytest
ruff check .
ruff format .
# Regenerate committed synthetic CSV:
python -m pocket_ml.synthetic
# Regenerate TS/Python normalize parity fixture (from repo root ml/):
python scripts/export_normalize_parity.py
```

## Layout

- `pocket_ml/` — package code (features, train, evaluate, export)
- `data/synthetic/` — committed labeled fixtures (`labeled_transactions.csv`)
- `data/raw/` — git-ignored real bank exports
- `reports/` — committed evaluation JSON/markdown
- `tests/` — pytest
- `notebooks/` — exploration only
