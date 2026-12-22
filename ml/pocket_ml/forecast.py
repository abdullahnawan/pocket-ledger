"""Month-end spend projection methods (amounts in integer cents)."""

from __future__ import annotations

import calendar
from datetime import date


def _days_in_month(year: int, month: int) -> int:
    return calendar.monthrange(year, month)[1]


def _spend_so_far(daily: dict[date, int], as_of: date) -> int:
    return sum(cents for day, cents in daily.items() if day <= as_of and cents > 0)


def baseline_project_month_end(
    daily: dict[date, int],
    *,
    year: int,
    month: int,
    as_of: date,
) -> int:
    """spend so far ÷ days elapsed × days in month."""
    days_elapsed = as_of.day
    if days_elapsed <= 0:
        return 0
    so_far = _spend_so_far(daily, as_of)
    dim = _days_in_month(year, month)
    return int(round(so_far / days_elapsed * dim))


def exponential_smoothing_project(
    daily: dict[date, int],
    *,
    year: int,
    month: int,
    as_of: date,
    alpha: float = 0.35,
) -> int:
    """Project remaining days using SES on observed daily totals, then add spend so far."""
    so_far = _spend_so_far(daily, as_of)
    series = [max(0, daily.get(date(year, month, d), 0)) for d in range(1, as_of.day + 1)]
    if not series:
        return 0
    level = float(series[0])
    for value in series[1:]:
        level = alpha * value + (1 - alpha) * level
    remaining = _days_in_month(year, month) - as_of.day
    return int(round(so_far + level * remaining))


def day_of_week_aware_project(
    daily: dict[date, int],
    *,
    year: int,
    month: int,
    as_of: date,
) -> int:
    """Average spend by weekday so far; apply averages to remaining calendar days."""
    so_far = _spend_so_far(daily, as_of)
    buckets: list[list[int]] = [[] for _ in range(7)]
    for d in range(1, as_of.day + 1):
        day = date(year, month, d)
        buckets[day.weekday()].append(max(0, daily.get(day, 0)))
    averages = [sum(vals) / len(vals) if vals else 0.0 for vals in buckets]
    # Fallback overall mean when a weekday never appeared yet.
    overall = so_far / as_of.day if as_of.day else 0.0
    averages = [a if a > 0 else overall for a in averages]

    projected_remaining = 0.0
    dim = _days_in_month(year, month)
    for d in range(as_of.day + 1, dim + 1):
        projected_remaining += averages[date(year, month, d).weekday()]
    return int(round(so_far + projected_remaining))


def synthesize_month_daily(
    *,
    year: int = 2026,
    month: int = 3,
    seed_pattern: list[int] | None = None,
) -> dict[date, int]:
    """Build a synthetic daily spend series for backtests (committed fixture math)."""
    pattern = seed_pattern or [900, 1100, 800, 1500, 2000, 2500, 700]
    dim = _days_in_month(year, month)
    out: dict[date, int] = {}
    for d in range(1, dim + 1):
        day = date(year, month, d)
        out[day] = pattern[day.weekday() % len(pattern)] + (d % 5) * 40
    return out


def mae_cents(predicted: int, actual: int) -> int:
    return abs(predicted - actual)
