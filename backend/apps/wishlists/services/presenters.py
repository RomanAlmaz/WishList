"""Build response dicts for wishlist / item API schemas."""

from __future__ import annotations

from django.http import HttpRequest

from apps.wishlists.models import Offer, WishItem, Wishlist
from apps.wishlists.services.birthday import days_until_birthday
from apps.wishlists.services.reservations import (
    active_reservation,
    get_guest_token,
    is_reserved_by_token,
)


def offer_to_public(offer: Offer) -> dict:
    return {
        "id": str(offer.id),
        "marketplace": offer.marketplace,
        "url": offer.url,
        "price": str(offer.price) if offer.price is not None else None,
        "currency": offer.currency,
        "stock_status": offer.stock_status,
        "is_best": offer.is_best,
    }


def item_to_public(
    item: WishItem,
    request: HttpRequest | None = None,
    *,
    guest_token: str | None = None,
) -> dict:
    offers = list(item.offers.all())
    best = next((o for o in offers if o.is_best), None)
    reservation = active_reservation(item)
    is_reserved = reservation is not None
    reserved_by_me = False
    if is_reserved:
        token = guest_token
        if token is None and request is not None:
            token = get_guest_token(request, item.id)
        reserved_by_me = is_reserved_by_token(item, token)

    # ui.md reservation_status free|reserved|mine - derived for clients
    if not is_reserved:
        reservation_status = "free"
    elif reserved_by_me:
        reservation_status = "mine"
    else:
        reservation_status = "reserved"

    return {
        "id": str(item.id),
        "title": item.title,
        "image_url": item.image_url or None,
        "source_url": item.source_url or None,
        "notes": item.notes or None,
        "is_reserved": is_reserved,
        "reserved_by_me": reserved_by_me,
        "reservation_status": reservation_status,
        "best_offer": offer_to_public(best) if best else None,
        "offers": [offer_to_public(o) for o in offers],
    }


def wishlist_summary(wishlist: Wishlist) -> dict:
    return {
        "id": str(wishlist.id),
        "slug": wishlist.slug,
        "title": wishlist.title,
        "birthday_date": wishlist.birthday_date.isoformat(),
        "background_color": wishlist.background_color,
        "items_count": wishlist.items.count(),
    }


def _items_newest_first(wishlist: Wishlist):
    """Newest first: higher sort_order (set on create) then newer created_at."""
    return wishlist.items.prefetch_related("offers", "reservations").order_by(
        "-sort_order",
        "-created_at",
    )


def wishlist_detail(wishlist: Wishlist, request: HttpRequest | None = None) -> dict:
    items = list(_items_newest_first(wishlist))
    summary = wishlist_summary(wishlist)
    summary["items_count"] = len(items)
    return {
        **summary,
        "items": [item_to_public(item, request) for item in items],
    }


def public_wishlist(
    wishlist: Wishlist,
    request: HttpRequest,
    item_filter: str = "all",
) -> dict:
    items_qs = _items_newest_first(wishlist)
    public_items = [item_to_public(item, request) for item in items_qs]

    if item_filter == "reserved":
        public_items = [i for i in public_items if i["is_reserved"]]
    elif item_filter == "free":
        public_items = [i for i in public_items if not i["is_reserved"]]

    return {
        "slug": wishlist.slug,
        "title": wishlist.title,
        "birthday_date": wishlist.birthday_date.isoformat(),
        "days_until_birthday": days_until_birthday(wishlist.birthday_date),
        "background_color": wishlist.background_color,
        "items": public_items,
    }
