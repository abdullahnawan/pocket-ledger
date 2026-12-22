from datetime import date

from pocket_ml.forecast import (
    baseline_project_month_end,
    day_of_week_aware_project,
    exponential_smoothing_project,
)


def test_baseline_projects_from_pace():
    # $10/day for 10 days in March (31 days) → $310
    daily = {date(2026, 3, d): 1000 for d in range(1, 11)}
    assert baseline_project_month_end(daily, year=2026, month=3, as_of=date(2026, 3, 10)) == 31000


def test_exponential_smoothing_runs():
    daily = {date(2026, 3, d): 1000 + (d % 3) * 100 for d in range(1, 16)}
    value = exponential_smoothing_project(daily, year=2026, month=3, as_of=date(2026, 3, 15))
    assert value > 0


def test_dow_aware_runs():
    days = (date(2026, 3, d) for d in range(1, 20))
    daily = {day: 800 if day.weekday() < 5 else 1500 for day in days}
    value = day_of_week_aware_project(daily, year=2026, month=3, as_of=date(2026, 3, 19))
    assert value > 0
