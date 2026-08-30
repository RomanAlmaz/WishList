"""Guest reservation cookies and token hashing."""

from __future__ import annotations

import hashlib
import secrets
from uuid import UUID

from django.conf import settings
from django.http import HttpRequest, HttpResponse
from django.utils import timezone

from apps.wishlists.models import Reservation, WishItem
from apps.wishlists.services.errors import (
    item_reserved,
    not_found,
    not_your_reservation,
)

# Cookie scheme: one HttpOnly cookie per item - wl_reserve_<item_uuid>
COOKIE_PREFIX = "wl_reserve_"
COOKIE_MAX_AGE = 7776000  # 90 days


def cookie_name(item_id: UUID | str) -> str:
    return f"{COOKIE_PREFIX}{item_id}"


def hash_token(token: str) -> str:
    return hashlib.sha256(token.encode("utf-8")).hexdigest()


def generate_token() -> str:
    return secrets.token_urlsafe(32)


def get_guest_token(request: HttpRequest, item_id: UUID | str) -> str | None:
    return request.COOKIES.get(cookie_name(item_id))


def set_reserve_cookie(response: HttpResponse, item_id: UUID | str, token: str) -> None:
    response.set_cookie(
        cookie_name(item_id),
        token,
        max_age=COOKIE_MAX_AGE,
        httponly=True,
        samesite="Lax",
        secure=not settings.DEBUG,
        path="/",
    )


def clear_reserve_cookie(response: HttpResponse, item_id: UUID | str) -> None:
    response.delete_cookie(cookie_name(item_id), path="/", samesite="Lax")


def active_reservation(wish_item: WishItem) -> Reservation | None:
    return wish_item.reservations.filter(released_at__isnull=True).first()


def is_reserved_by_token(wish_item: WishItem, token: str | None) -> bool:
    if not token:
        return False
    reservation = active_reservation(wish_item)
    if reservation is None:
        return False
    return reservation.guest_token_hash == hash_token(token)


def reserve_item(wish_item: WishItem, request: HttpRequest) -> tuple[str, Reservation]:
    """
    Create active reservation. Returns (plain_token, reservation).
    Raises ApiError on conflict.
    """
    existing = active_reservation(wish_item)
    if existing is not None:
        token = get_guest_token(request, wish_item.id)
        if token and existing.guest_token_hash == hash_token(token):
            return token, existing
        raise item_reserved()

    token = generate_token()
    reservation = Reservation.objects.create(
        wish_item=wish_item,
        guest_token_hash=hash_token(token),
    )
    return token, reservation


def release_item(wish_item: WishItem, request: HttpRequest) -> Reservation:
    reservation = active_reservation(wish_item)
    if reservation is None:
        raise not_found()

    token = get_guest_token(request, wish_item.id)
    if not token or reservation.guest_token_hash != hash_token(token):
        raise not_your_reservation()

    reservation.released_at = timezone.now()
    reservation.save(update_fields=["released_at"])
    return reservation
