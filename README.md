# Pocket Ledger

A mobile budget app for Canadian students and young adults.

Log a purchase in under 10 seconds, see where this month’s money went, import a
CSV from a Canadian bank, or link an account with **Plaid** for near-auto sync.

A data science layer sits on top: merchant cleanup, category suggestions,
month-end forecast, unusual-spend flags, and plain-language insights. Training
happens in Python (`ml/`); inference runs on the phone in TypeScript (`src/ml/`).

## Stack

- **App:** Expo (React Native) + TypeScript strict, Expo Router
- **Backend:** Supabase (Postgres, Auth, Row Level Security)
- **Data:** TanStack Query
- **CSV:** papaparse + Expo document picker
- **Bank sync:** Plaid (Edge Functions; secrets server-side)
- **Data science:** Python + scikit-learn offline; TS on-device inference
- **Tests:** Jest + RNTL; pytest for `ml/`
- **CI:** GitHub Actions (typecheck, lint, Jest, pytest)

## Status

Phases 0–10 are implemented on the app/DS path: auth, ledger, budgets, CSV,
Plaid, normalizer, categorizer (baseline + TF-IDF/LR), forecast, anomalies,
insights. Release polish (icon, EAS APK, empty-state pass) is still open.

### Measured metrics (from `ml/reports/` only)

| Report | Dataset | Headline |
|---|---|---|
| `categorizer_baseline.json` | synthetic 500 rows (375/125 split) | accuracy 1.0, macro-F1 1.0 |
| `categorizer_tfidf.json` | same | TF-IDF/LR macro-F1 1.0 (baseline also 1.0 — synthetic is separable) |
| `forecast_backtest.json` | 3 synthetic months | winner **dow_aware**, mean MAE ≈ $5.95 |

Real-bank re-eval is deferred until labeled raw exports exist (`categorizer_real_data.md`).

## Run locally

```bash
npm install
cp .env.example .env.local
# Put your Supabase project URL and publishable key in .env.local
npm start
```

Then press `w` for the phone-width web preview, or scan with Expo Go / a
dev client (Plaid Link needs an EAS development build).

```bash
npm run typecheck
npm run lint
npm test
cd ml && python -m venv .venv && pip install -e ".[dev,train]" && pytest
```

Regenerate ML artifacts:

```bash
cd ml
python -m pocket_ml.synthetic
python scripts/eval_categorizer_baseline.py
python scripts/train_categorizer.py
python scripts/backtest_forecast.py
```

## License

Not yet licensed.
