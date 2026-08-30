"""Wishlist / item / public schemas (sync with contracts/api.md)."""

from __future__ import annotations

from datetime import date
from typing import Literal

from ninja import Schema
from pydantic import Field, field_validator


StockStatus = Literal["in_stock", "out_of_stock", "unknown"]
ItemFilter = Literal["all", "reserved", "free"]
ReservationStatus = Literal["free", "reserved", "mine"]


class PublicOfferOut(Schema):
    id: str
    marketplace: str
    url: str
    price: str | None
    currency: str
    stock_status: StockStatus
    is_best: bool


class PublicWishItemOut(Schema):
    id: str
    title: str
    image_url: str | None
    source_url: str | None
    notes: str | None
    is_reserved: bool
    reserved_by_me: bool
    reservation_status: ReservationStatus
    best_offer: PublicOfferOut | None
    offers: list[PublicOfferOut]


class PublicWishlistOut(Schema):
    slug: str
    title: str
    birthday_date: str
    days_until_birthday: int
    background_color: str
    items: list[PublicWishItemOut]


class ParsePreviewOut(Schema):
    ok: bool
    title: str | None
    price: str | None
    currency: str | None
    image_url: str | None
    stock_status: StockStatus | None
    marketplace: str | None
    source_url: str
    needs_manual: bool


class WishlistSummaryOut(Schema):
    id: str
    slug: str
    title: str
    birthday_date: str
    background_color: str
    items_count: int


class WishlistDetailOut(WishlistSummaryOut):
    items: list[PublicWishItemOut]


class WishlistListOut(Schema):
    items: list[WishlistSummaryOut]


class WishlistCreateIn(Schema):
    title: str = Field(min_length=1, max_length=255)
    birthday_date: date
    background_color: str | None = None

    @field_validator("background_color")
    @classmethod
    def validate_hex(cls, v: str | None) -> str | None:
        if v is None:
            return v
        v = v.strip()
        if not v:
            return None
        import re

        if not re.fullmatch(r"#[0-9A-Fa-f]{6}", v):
            raise ValueError("background_color must be #RRGGBB")
        return v.upper() if v.startswith("#") else v


class WishlistPatchIn(Schema):
    title: str | None = Field(default=None, min_length=1, max_length=255)
    birthday_date: date | None = None
    background_color: str | None = None

    @field_validator("background_color")
    @classmethod
    def validate_hex(cls, v: str | None) -> str | None:
        if v is None:
            return v
        v = v.strip()
        import re

        if not re.fullmatch(r"#[0-9A-Fa-f]{6}", v):
            raise ValueError("background_color must be #RRGGBB")
        return v.upper()


class ParseUrlIn(Schema):
    url: str = Field(min_length=1, max_length=2048)


class ItemCreateIn(Schema):
    title: str = Field(min_length=1, max_length=512)
    image_url: str | None = None
    source_url: str | None = None
    notes: str | None = None
    price: str | None = None
    currency: str = "RUB"
    offer_url: str | None = None


class ItemPatchIn(Schema):
    title: str | None = Field(default=None, min_length=1, max_length=512)
    image_url: str | None = None
    source_url: str | None = None
    notes: str | None = None
    price: str | None = None
    currency: str | None = None
    offer_url: str | None = None
    sort_order: int | None = None


class OkResponse(Schema):
    ok: bool = True


class ReserveResponse(Schema):
    ok: bool = True
    item: PublicWishItemOut
