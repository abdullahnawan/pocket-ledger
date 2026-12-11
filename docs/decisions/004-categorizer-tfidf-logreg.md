# ADR-004: Categorizer = TF-IDF char n-grams + logistic regression

## Status

Accepted (2026-12-10)

## Context

We need on-device category suggestions without a model server. Candidates:

1. Keyword rules + per-merchant history (baseline)
2. TF-IDF (character n-grams) + logistic regression, exported to JSON for TypeScript
3. Heavier models (gradient boosting, small neural nets)

## Decision

Ship **(2)** for suggestions, keep **(1)** as the measured baseline.

- Character n-grams handle bank mess (`tim`/`hortons` fragments) better than whole-word bags.
- Multinomial logistic regression is explainable in interviews (coefficients, classes) and exports cleanly (`vocabulary`, `idf`, `coef`, `intercept`).
- Inference is a TF-IDF vector + dot product + softmax in TypeScript; Python/TS parity is tested on a fixture.

## Doubt-driven pushback

- On the current synthetic set, baseline already hits perfect scores because each merchant maps to one category — LR is not “winning” yet on this data.
- Real value shows up with messy unseen merchants and user corrections; we still ship LR so the phone path and parity harness exist before real-data re-eval.
- If real-data macro-F1 does not beat baseline, we keep baseline in the app and say so in the report (honesty rule).

## Consequences

- Training needs `pip install -e ".[dev,train]"` (pandas/sklearn).
- Model JSON lives at `src/ml/models/categorizer.json`; regenerate via `python scripts/train_categorizer.py`.
- Evaluation reports: `ml/reports/categorizer_baseline.json`, `ml/reports/categorizer_tfidf.json`.
