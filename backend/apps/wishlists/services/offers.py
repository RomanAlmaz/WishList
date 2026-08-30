"""Offer helpers: best-price recount and updates from parse results."""

from __future__ import annotations

from decimal import Decimal, InvalidOperation
from typing import Any

from django.db import transaction
from django.utils import timezone

from apps.wishlists.models import Offer, WishItem


def parse_decimal(value: str | Decimal | None) -> Decimal | None:
    if value is None or value == "":
        return None
    if isinstance(value, Decimal):
        return value
    try:
        return Decimal(str(value).replace(",", ".").replace(" ", "").strip())
    except (InvalidOperation, ValueError):
        return None


@transaction.atomic
def recount_best_offer(wish_item: WishItem) -> Offer | None:
    """
    Mark one best offer: min price among in_stock;
    if none in stock - min price among all with price.
    Clears is_best when no priced offers.
    """
    offers = list(wish_item.offers.all())
    for offer in offers:
        if offer.is_best:
            offer.is_best = False
            offer.save(update_fields=["is_best"])

    priced = [o for o in offers if o.price is not None]
    if not priced:
        # title-only / no price: still mark a single (or first) offer as best
        if not offers:
            return None
        best = offers[0]
        best.is_best = True
        best.save(update_fields=["is_best"])
        return best

    in_stock = [
        o for o in priced if o.stock_status == Offer.StockStatus.IN_STOCK
    ]
    candidates = in_stock if in_stock else priced
    best = min(candidates, key=lambda o: o.price)  # type: ignore[arg-type, return-value]
    best.is_best = True
    best.save(update_fields=["is_best"])
    return best


def ensure_offer_from_create(
    wish_item: WishItem,
    *,
    offer_url: str | None,
    price: str | None,
    currency: str,
    marketplace: str = Offer.Marketplace.MANUAL,
    stock_status: str = Offer.StockStatus.UNKNOWN,
) -> Offer:
    """Always create at least one Offer (manual title-only included)."""
    url = (offer_url or wish_item.source_url or "").strip() or "#"
    offer = Offer.objects.create(
        wish_item=wish_item,
        marketplace=marketplace
        if marketplace in Offer.Marketplace.values
        else Offer.Marketplace.MANUAL,
        url=url,
        price=parse_decimal(price),
        currency=(currency or "RUB")[:3].upper(),
        stock_status=stock_status
        if stock_status in Offer.StockStatus.values
        else Offer.StockStatus.UNKNOWN,
        is_best=False,
        last_checked_at=timezone.now(),
    )
    recount_best_offer(wish_item)
    return offer


def apply_parse_to_offer(
    offer: Offer,
    parsed: dict[str, Any],
) -> Offer:
    """Update offer fields from LinkParser result dict."""
    price = parse_decimal(parsed.get("price"))
    if price is not None:
        offer.price = price
    currency = parsed.get("currency")
    if currency:
        offer.currency = str(currency)[:3].upper()
    stock = parsed.get("stock_status")
    if stock in Offer.StockStatus.values:
        offer.stock_status = stock
    marketplace = parsed.get("marketplace")
    if marketplace in Offer.Marketplace.values:
        offer.marketplace = marketplace
    url = parsed.get("source_url") or parsed.get("url")
    if url:
        offer.url = url
    offer.last_checked_at = timezone.now()
    offer.save()
    return offer


def upsert_offer_from_parse(wish_item: WishItem, parsed: dict[str, Any]) -> Offer:
    """
    Update primary offer matching source_url / first offer, or create new.
    Then recount is_best.
    """
    url = parsed.get("source_url") or wish_item.source_url
    marketplace = parsed.get("marketplace") or Offer.Marketplace.OTHER
    if marketplace not in Offer.Marketplace.values:
        marketplace = Offer.Marketplace.OTHER

    offer = None
    if url:
        offer = wish_item.offers.filter(url=url).first()
    if offer is None:
        offer = wish_item.offers.order_by("-is_best", "created_at").first()

    if offer is None:
        if not url:
            url = "#"
        offer = Offer(
            wish_item=wish_item,
            marketplace=marketplace,
            url=url,
            currency="RUB",
            stock_status=Offer.StockStatus.UNKNOWN,
        )

    apply_parse_to_offer(offer, {**parsed, "marketplace": marketplace, "source_url": url})
    recount_best_offer(wish_item)
    return offer
