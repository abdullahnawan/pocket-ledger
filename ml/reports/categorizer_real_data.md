# Categorizer re-evaluation on real data

**Status:** deferred — no committed real-bank evaluation yet.

`ml/data/raw/` is git-ignored. When Abdullah drops real labeled exports there,
re-run:

```bash
cd ml
python scripts/train_categorizer.py  # point dataset path at raw labels when wired
```

Commit only the new report under `ml/reports/` (never the raw CSV). Until then,
all published numbers come from `ml/data/synthetic/labeled_transactions.csv`
(see `categorizer_baseline.json` and `categorizer_tfidf.json`).
