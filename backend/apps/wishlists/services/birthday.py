"""Birthday countdown helpers."""

from __future__ import annotations

from datetime import date


def days_until_birthday(birthday: date, today: date | None = None) -> int:
    """Days until next birthday occurrence. Today -> 0. Range 0..366."""
    today = today or date.today()
    month, day = birthday.month, birthday.day

    def safe_date(year: int) -> date:
        try:
            return date(year, month, day)
        except ValueError:
            # Feb 29 on non-leap year -> Feb 28
            return date(year, month, day - 1)

    this_year = safe_date(today.year)
    if this_year >= today:
        return (this_year - today).days
    next_year = safe_date(today.year + 1)
    return (next_year - today).days
