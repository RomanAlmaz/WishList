from django.contrib import admin

from .models import Offer, Reservation, WishItem, Wishlist


class WishItemInline(admin.TabularInline):
    model = WishItem
    extra = 0
    fields = ("title", "sort_order", "source_url", "created_at")
    readonly_fields = ("created_at",)
    show_change_link = True


@admin.register(Wishlist)
class WishlistAdmin(admin.ModelAdmin):
    list_display = ("title", "slug", "owner", "birthday_date", "created_at")
    list_filter = ("birthday_date",)
    search_fields = ("title", "slug", "owner__email")
    readonly_fields = ("id", "created_at", "updated_at")
    prepopulated_fields: dict = {}
    inlines = [WishItemInline]


class OfferInline(admin.TabularInline):
    model = Offer
    extra = 0
    fields = (
        "marketplace",
        "url",
        "price",
        "currency",
        "stock_status",
        "is_best",
        "last_checked_at",
    )
    readonly_fields = ("last_checked_at",)


class ReservationInline(admin.TabularInline):
    model = Reservation
    extra = 0
    fields = ("guest_token_hash", "created_at", "released_at")
    readonly_fields = ("created_at",)


@admin.register(WishItem)
class WishItemAdmin(admin.ModelAdmin):
    list_display = ("title", "wishlist", "sort_order", "created_at")
    list_filter = ("wishlist",)
    search_fields = ("title", "source_url", "wishlist__slug")
    readonly_fields = ("id", "created_at", "updated_at")
    inlines = [OfferInline, ReservationInline]


@admin.register(Offer)
class OfferAdmin(admin.ModelAdmin):
    list_display = (
        "wish_item",
        "marketplace",
        "price",
        "currency",
        "stock_status",
        "is_best",
        "last_checked_at",
    )
    list_filter = ("marketplace", "stock_status", "is_best")
    search_fields = ("url", "wish_item__title")
    readonly_fields = ("id", "created_at")


@admin.register(Reservation)
class ReservationAdmin(admin.ModelAdmin):
    list_display = ("id", "wish_item", "created_at", "released_at", "is_active_display")
    list_filter = ("released_at",)
    search_fields = ("wish_item__title", "guest_token_hash")
    readonly_fields = ("id", "created_at")

    @admin.display(boolean=True, description="active")
    def is_active_display(self, obj: Reservation) -> bool:
        return obj.is_active
