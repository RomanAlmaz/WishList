"""Owner + public wishlist / item API routers."""

from uuid import UUID

from django.db import transaction
from django.http import JsonResponse
from ninja import Query, Router
from ninja.security import django_auth

from apps.parsing import default_parser
from apps.wishlists.models import Offer, WishItem, Wishlist
from apps.wishlists.schemas import (
    ItemCreateIn,
    ItemPatchIn,
    OkResponse,
    ParsePreviewOut,
    ParseUrlIn,
    PublicWishItemOut,
    PublicWishlistOut,
    ReserveResponse,
    WishlistCreateIn,
    WishlistDetailOut,
    WishlistListOut,
    WishlistPatchIn,
)
from apps.wishlists.services.csrf import csrf_guard
from apps.wishlists.services.errors import forbidden, not_found, validation_error
from apps.wishlists.services.offers import (
    ensure_offer_from_create,
    parse_decimal,
    recount_best_offer,
    upsert_offer_from_parse,
)
from apps.wishlists.services.presenters import (
    item_to_public,
    public_wishlist,
    wishlist_detail,
    wishlist_summary,
)
from apps.wishlists.services.reservations import (
    clear_reserve_cookie,
    release_item,
    reserve_item,
    set_reserve_cookie,
)

me_router = Router(tags=["wishlists"], auth=django_auth)
# csrf_guard: anonymous GET ok; mutating reserve/release require CSRF cookie+header
public_router = Router(tags=["public"], auth=csrf_guard)

DEFAULT_BG = "#E8EEF0"


def _owned_wishlist(request, wishlist_id: UUID) -> Wishlist:
    try:
        wishlist = Wishlist.objects.get(id=wishlist_id)
    except Wishlist.DoesNotExist as exc:
        raise not_found() from exc
    if wishlist.owner_id != request.user.id:
        raise forbidden()
    return wishlist


def _owned_item(request, item_id: UUID) -> WishItem:
    try:
        item = WishItem.objects.select_related("wishlist").get(id=item_id)
    except WishItem.DoesNotExist as exc:
        raise not_found() from exc
    if item.wishlist.owner_id != request.user.id:
        raise forbidden()
    return item


# --- Owner wishlists ---


@me_router.get("/wishlists", response=WishlistListOut)
def list_wishlists(request):
    qs = Wishlist.objects.filter(owner=request.user)
    return {"items": [wishlist_summary(w) for w in qs]}


@me_router.post("/wishlists", response=WishlistDetailOut)
def create_wishlist(request, payload: WishlistCreateIn):
    bg = payload.background_color or DEFAULT_BG
    wishlist = Wishlist.objects.create(
        owner=request.user,
        slug=Wishlist.make_unique_slug(),
        title=payload.title.strip(),
        birthday_date=payload.birthday_date,
        background_color=bg,
    )
    return wishlist_detail(wishlist, request)


@me_router.get("/wishlists/{wishlist_id}", response=WishlistDetailOut)
def get_wishlist(request, wishlist_id: UUID):
    wishlist = _owned_wishlist(request, wishlist_id)
    return wishlist_detail(wishlist, request)


@me_router.patch("/wishlists/{wishlist_id}", response=WishlistDetailOut)
def patch_wishlist(request, wishlist_id: UUID, payload: WishlistPatchIn):
    wishlist = _owned_wishlist(request, wishlist_id)
    data = payload.dict(exclude_unset=True)
    if "title" in data and data["title"] is not None:
        wishlist.title = data["title"].strip()
    if "birthday_date" in data and data["birthday_date"] is not None:
        wishlist.birthday_date = data["birthday_date"]
    if "background_color" in data and data["background_color"] is not None:
        wishlist.background_color = data["background_color"]
    wishlist.save()
    return wishlist_detail(wishlist, request)


@me_router.delete("/wishlists/{wishlist_id}", response=OkResponse)
def delete_wishlist(request, wishlist_id: UUID):
    wishlist = _owned_wishlist(request, wishlist_id)
    wishlist.delete()
    return {"ok": True}


# --- Owner items ---


@me_router.post(
    "/wishlists/{wishlist_id}/items/parse",
    response=ParsePreviewOut,
)
def parse_item_url(request, wishlist_id: UUID, payload: ParseUrlIn):
    _owned_wishlist(request, wishlist_id)
    url = payload.url.strip()
    if not url:
        raise validation_error()
    result = default_parser.parse(url)
    return result.to_dict()


@me_router.post(
    "/wishlists/{wishlist_id}/items",
    response=PublicWishItemOut,
)
@transaction.atomic
def create_item(request, wishlist_id: UUID, payload: ItemCreateIn):
    wishlist = _owned_wishlist(request, wishlist_id)
    max_order = (
        wishlist.items.order_by("-sort_order").values_list("sort_order", flat=True).first()
    )
    sort_order = (max_order or 0) + 1

    marketplace = Offer.Marketplace.MANUAL
    stock = Offer.StockStatus.UNKNOWN
    source_url = payload.source_url or payload.offer_url

    if source_url:
        preview = default_parser.parse(source_url)
        if preview.marketplace in Offer.Marketplace.values:
            marketplace = preview.marketplace
        if preview.stock_status in Offer.StockStatus.values:
            stock = preview.stock_status

    item = WishItem.objects.create(
        wishlist=wishlist,
        title=payload.title.strip(),
        image_url=payload.image_url or None,
        source_url=source_url or None,
        notes=payload.notes or None,
        sort_order=sort_order,
    )
    ensure_offer_from_create(
        item,
        offer_url=payload.offer_url or source_url,
        price=payload.price,
        currency=payload.currency or "RUB",
        marketplace=marketplace,
        stock_status=stock,
    )
    item = WishItem.objects.prefetch_related("offers", "reservations").get(id=item.id)
    return item_to_public(item, request)


@me_router.patch("/items/{item_id}", response=PublicWishItemOut)
@transaction.atomic
def patch_item(request, item_id: UUID, payload: ItemPatchIn):
    item = _owned_item(request, item_id)
    data = payload.dict(exclude_unset=True)

    for field in ("title", "image_url", "source_url", "notes", "sort_order"):
        if field in data:
            value = data[field]
            if field == "title" and value is not None:
                value = value.strip()
            setattr(item, field, value)
    item.save()

    price = data.get("price") if "price" in data else None
    currency = data.get("currency") if "currency" in data else None
    offer_url = data.get("offer_url") if "offer_url" in data else None

    if any(k in data for k in ("price", "currency", "offer_url")):
        offer = item.offers.order_by("-is_best", "created_at").first()
        if offer is None and (offer_url or item.source_url or price is not None):
            ensure_offer_from_create(
                item,
                offer_url=offer_url or item.source_url,
                price=price,
                currency=currency or "RUB",
            )
        elif offer is not None:
            if "price" in data:
                offer.price = parse_decimal(price)
            if currency:
                offer.currency = currency[:3].upper()
            if offer_url:
                offer.url = offer_url
            offer.save()
            recount_best_offer(item)

    item = WishItem.objects.prefetch_related("offers", "reservations").get(id=item.id)
    return item_to_public(item, request)


@me_router.delete("/items/{item_id}", response=OkResponse)
def delete_item(request, item_id: UUID):
    item = _owned_item(request, item_id)
    item.delete()
    return {"ok": True}


@me_router.post("/items/{item_id}/refresh", response=PublicWishItemOut)
@transaction.atomic
def refresh_item(request, item_id: UUID):
    item = _owned_item(request, item_id)
    url = item.source_url
    if not url:
        offer = item.offers.order_by("-is_best", "created_at").first()
        url = offer.url if offer else None
    if not url:
        raise validation_error()

    parsed = default_parser.parse(url)
    if parsed.title:
        item.title = parsed.title
    if parsed.image_url:
        item.image_url = parsed.image_url
    if parsed.source_url and not item.source_url:
        item.source_url = parsed.source_url
    item.save()
    upsert_offer_from_parse(item, parsed.to_dict())
    item = WishItem.objects.prefetch_related("offers", "reservations").get(id=item.id)
    return item_to_public(item, request)


# --- Public ---


@public_router.get("/{slug}", response=PublicWishlistOut)
def get_public_wishlist(
    request,
    slug: str,
    filter: str = Query("all"),  # noqa: A002 - matches api.md query name
):
    if filter not in ("all", "reserved", "free"):
        raise validation_error()
    try:
        wishlist = Wishlist.objects.get(slug=slug)
    except Wishlist.DoesNotExist as exc:
        raise not_found() from exc
    return public_wishlist(wishlist, request, item_filter=filter)


@public_router.post(
    "/{slug}/items/{item_id}/reserve",
    response=ReserveResponse,
)
def reserve_public_item(request, slug: str, item_id: UUID):
    try:
        wishlist = Wishlist.objects.get(slug=slug)
        item = WishItem.objects.prefetch_related("offers", "reservations").get(
            id=item_id, wishlist=wishlist
        )
    except (Wishlist.DoesNotExist, WishItem.DoesNotExist) as exc:
        raise not_found() from exc

    token, _reservation = reserve_item(item, request)
    item = WishItem.objects.prefetch_related("offers", "reservations").get(id=item.id)
    body = {
        "ok": True,
        "item": item_to_public(item, request, guest_token=token),
    }
    response = JsonResponse(body)
    set_reserve_cookie(response, item.id, token)
    return response


@public_router.post(
    "/{slug}/items/{item_id}/release",
    response=ReserveResponse,
)
def release_public_item(request, slug: str, item_id: UUID):
    try:
        wishlist = Wishlist.objects.get(slug=slug)
        item = WishItem.objects.prefetch_related("offers", "reservations").get(
            id=item_id, wishlist=wishlist
        )
    except (Wishlist.DoesNotExist, WishItem.DoesNotExist) as exc:
        raise not_found() from exc

    release_item(item, request)
    item = WishItem.objects.prefetch_related("offers", "reservations").get(id=item.id)
    body = {"ok": True, "item": item_to_public(item, request)}
    response = JsonResponse(body)
    clear_reserve_cookie(response, item.id)
    return response
