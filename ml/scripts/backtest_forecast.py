"""Backtest month-end forecast methods → ml/reports/forecast_backtest.json."""

from __future__ import annotations

import json
from datetime import UTC, date, datetime
from pathlib import Path

from pocket_ml.forecast import (
    baseline_project_month_end,
    day_of_week_aware_project,
    exponential_smoothing_project,
    mae_cents,
    synthesize_month_daily,
)

REPORTS = Path(__file__).resolve().parents[1] / "reports"


def run_month(year: int, month: int, pattern: list[int]) -> dict:
    daily = synthesize_month_daily(year=year, month=month, seed_pattern=pattern)
    actual = sum(v for v in daily.values() if v > 0)
    by_day: dict[str, dict[str, float]] = {"baseline": {}, "exp_smooth": {}, "dow_aware": {}}
    for as_day in range(5, 28):
        as_of = date(year, month, as_day)
        if as_of.month != month:
            break
        preds = {
            "baseline": baseline_project_month_end(daily, year=year, month=month, as_of=as_of),
            "exp_smooth": exponential_smoothing_project(
                daily, year=year, month=month, as_of=as_of
            ),
            "dow_aware": day_of_week_aware_project(daily, year=year, month=month, as_of=as_of),
        }
        for name, pred in preds.items():
            by_day[name][str(as_day)] = round(mae_cents(pred, actual) / 100.0, 4)
    means = {
        name: round(sum(vals.values()) / len(vals), 4) if vals else 0.0
        for name, vals in by_day.items()
    }
    winner = min(means, key=means.get)  # type: ignore[arg-type]
    return {
        "year": year,
        "month": month,
        "actual_cents": actual,
        "mae_dollars_by_day_of_month": by_day,
        "mean_mae_dollars": means,
        "winner": winner,
    }


def main() -> None:
    months = [
        run_month(2026, 1, [900, 1100, 800, 1500, 2000, 2500, 700]),
        run_month(2026, 2, [1000, 1200, 900, 1400, 1800, 2200, 800]),
        run_month(2026, 3, [850, 950, 1050, 1600, 2100, 2700, 750]),
    ]
    aggregate = {"baseline": 0.0, "exp_smooth": 0.0, "dow_aware": 0.0}
    for m in months:
        for k, v in m["mean_mae_dollars"].items():
            aggregate[k] += v
    for k in aggregate:
        aggregate[k] = round(aggregate[k] / len(months), 4)
    winner = min(aggregate, key=aggregate.get)  # type: ignore[arg-type]

    report = {
        "evaluated_at": datetime.now(UTC).isoformat(),
        "dataset": {
            "type": "synthetic_daily_patterns",
            "months": len(months),
            "note": "Hand-built weekday patterns, not real bank history.",
        },
        "methods": ["baseline", "exp_smooth", "dow_aware"],
        "mean_mae_dollars_overall": aggregate,
        "winner": winner,
        "months": months,
    }
    REPORTS.mkdir(parents=True, exist_ok=True)
    out = REPORTS / "forecast_backtest.json"
    out.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {out} winner={winner} mae={aggregate}")


if __name__ == "__main__":
    main()
