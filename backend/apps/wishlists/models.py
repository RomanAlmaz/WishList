from __future__ import annotations

import secrets
import string
import uuid

from django.conf import settings
from django.core.validators import RegexValidator
from django.db import models


SLUG_ALPHABET = string.ascii_lowercase + string.digits
SLUG_MIN_LEN = 8
SLUG_MAX_LEN = 12

slug_validator = RegexValidator(
    regex=rf"^[a-z0-9]{{{SLUG_MIN_LEN},{SLUG_MAX_LEN}}}$",
    message=f"Slug must be {SLUG_MIN_LEN}-{SLUG_MAX_LEN} chars [a-z0-9].",
)


def generate_wishlist_slug(length: int | None = None) -> str:
    """Random public slug: 8-12 chars from [a-z0-9]."""
    if length is None:
        length = secrets.choice(range(SLUG_MIN_LEN, SLUG_MAX_LEN + 1))
    if not SLUG_MIN_LEN <= length <= SLUG_MAX_LEN:
        raise ValueError(f"length must be {SLUG_MIN_LEN}-{SLUG_MAX_LEN}")
    return "".join(secrets.choice(SLUG_ALPHABET) for _ in range(length))


class Wishlist(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    owner = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="wishlists",
    )
    slug = models.CharField(
        max_length=SLUG_MAX_LEN,
        unique=True,
        validators=[slug_validator],
        db_index=True,
    )
    title = models.CharField(max_length=255)
    birthday_date = models.DateField()
    background_color = models.CharField(max_length=32, default="#E8EEF0")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"{self.title} ({self.slug})"

    @classmethod
    def make_unique_slug(cls, max_attempts: int = 32) -> str:
        """Generate a slug not yet used in DB."""
        for _ in range(max_attempts):
            candidate = generate_wishlist_slug()
            if not cls.objects.filter(slug=candidate).exists():
                return candidate
        raise RuntimeError("Could not generate unique wishlist slug")


class WishItem(models.Model):
    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    wishlist = models.ForeignKey(
        Wishlist,
        on_delete=models.CASCADE,
        related_name="items",
    )
    title = models.CharField(max_length=512)
    image_url = models.URLField(max_length=2048, blank=True, null=True)
    source_url = models.URLField(max_length=2048, blank=True, null=True)
    notes = models.TextField(blank=True, null=True)
    sort_order = models.IntegerField(default=0)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["sort_order", "-created_at"]

    def __str__(self) -> str:
        return self.title


class Offer(models.Model):
    class Marketplace(models.TextChoices):
        WILDBERRIES = "wildberries", "Wildberries"
        OZON = "ozon", "Ozon"
        YANDEX_MARKET = "yandex_market", "Yandex Market"
        STEAM = "steam", "Steam"
        MANUAL = "manual", "Manual"
        OTHER = "other", "Other"

    class StockStatus(models.TextChoices):
        IN_STOCK = "in_stock", "In stock"
        OUT_OF_STOCK = "out_of_stock", "Out of stock"
        UNKNOWN = "unknown", "Unknown"

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    wish_item = models.ForeignKey(
        WishItem,
        on_delete=models.CASCADE,
        related_name="offers",
    )
    marketplace = models.CharField(
        max_length=32,
        choices=Marketplace.choices,
        default=Marketplace.OTHER,
    )
    url = models.URLField(max_length=2048)
    price = models.DecimalField(max_digits=12, decimal_places=2, blank=True, null=True)
    currency = models.CharField(max_length=3, default="RUB")
    stock_status = models.CharField(
        max_length=16,
        choices=StockStatus.choices,
        default=StockStatus.UNKNOWN,
    )
    is_best = models.BooleanField(default=False)
    last_checked_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ["-is_best", "price"]
        constraints = [
            models.UniqueConstraint(
                fields=["wish_item"],
                condition=models.Q(is_best=True),
                name="unique_best_offer_per_wish_item",
            ),
        ]

    def __str__(self) -> str:
        return f"{self.marketplace} {self.price} {self.currency}"


class Reservation(models.Model):
    """Guest reservation of a wish item. Active when released_at is null."""

    id = models.UUIDField(primary_key=True, default=uuid.uuid4, editable=False)
    wish_item = models.ForeignKey(
        WishItem,
        on_delete=models.CASCADE,
        related_name="reservations",
    )
    guest_token_hash = models.CharField(max_length=128)
    created_at = models.DateTimeField(auto_now_add=True)
    released_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        ordering = ["-created_at"]
        constraints = [
            models.UniqueConstraint(
                fields=["wish_item"],
                condition=models.Q(released_at__isnull=True),
                name="unique_active_reservation_per_wish_item",
            ),
        ]

    def __str__(self) -> str:
        state = "active" if self.released_at is None else "released"
        return f"Reservation {self.id} ({state})"

    @property
    def is_active(self) -> bool:
        return self.released_at is None
