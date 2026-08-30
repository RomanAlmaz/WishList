"""Parsing result types."""

from __future__ import annotations

from dataclasses import dataclass, asdict
from typing import Any


@dataclass
class ParsedProduct:
    ok: bool
    title: str | None
    price: str | None
    currency: str | None
    image_url: str | None
    stock_status: str | None
    marketplace: str | None
    source_url: str
    needs_manual: bool

    def to_dict(self) -> dict[str, Any]:
        return asdict(self)


def fallback(source_url: str, **partial: Any) -> ParsedProduct:
    """Graceful parse failure - frontend shows manual form."""
    return ParsedProduct(
        ok=False,
        title=partial.get("title"),
        price=partial.get("price"),
        currency=partial.get("currency"),
        image_url=partial.get("image_url"),
        stock_status=partial.get("stock_status"),
        marketplace=partial.get("marketplace"),
        source_url=source_url,
        needs_manual=True,
    )


def success(
    source_url: str,
    *,
    title: str | None,
    price: str | None = None,
    currency: str | None = "RUB",
    image_url: str | None = None,
    stock_status: str | None = "unknown",
    marketplace: str | None = "other",
) -> ParsedProduct:
    needs_manual = not bool(title)
    return ParsedProduct(
        ok=not needs_manual,
        title=title,
        price=price,
        currency=currency,
        image_url=image_url,
        stock_status=stock_status,
        marketplace=marketplace,
        source_url=source_url,
        needs_manual=needs_manual,
    )
