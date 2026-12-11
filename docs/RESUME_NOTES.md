# Resume notes (backed by repo reports)

Use only numbers that appear under `ml/reports/`.

- Built an on-device TF-IDF + logistic-regression spend categorizer with Python↔TypeScript parity tests; eval on synthetic labeled bank-style merchants in `ml/reports/categorizer_tfidf.json` (macro-F1 1.0; baseline also 1.0 — note synthetic separability).
- Shipped a keyword/history baseline and kept it as the honesty check (`ml/reports/categorizer_baseline.json`).
- Backtested month-end spend projections (pace vs exponential smoothing vs day-of-week averages); selected day-of-week-aware with mean MAE ≈ $5.95 on synthetic months (`ml/reports/forecast_backtest.json`).
- Product: Expo + Supabase budget app with CAD cents ledger, Canadian CSV import, and Plaid live sync (secrets in Edge Functions).
