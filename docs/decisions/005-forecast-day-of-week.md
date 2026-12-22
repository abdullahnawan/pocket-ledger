# ADR-005: Month-end forecast = day-of-week-aware averages

## Status

Accepted (2026-12-10)

## Context

Project remaining month spend from daily totals so far. Compared on synthetic weekday patterns (`ml/reports/forecast_backtest.json`):

1. Baseline pace: spend so far ÷ days elapsed × days in month
2. Exponential smoothing of daily totals
3. Day-of-week-aware: average spend per weekday so far, applied to remaining calendar days

## Decision

Ship **day-of-week-aware** in TypeScript (`src/ml/forecast.ts`).

On the synthetic backtest it had the lowest mean MAE in dollars (~$5.95 vs baseline ~$17.24 and SES ~$32.39).

## Consequences

- UI copy should explain weekday averages plainly (no ML jargon).
- Re-run `python scripts/backtest_forecast.py` when real daily histories exist; keep baseline in the report for honesty.
