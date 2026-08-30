"""
Daily price refresh: reparse offers, update price/stock, recount is_best.
One item failure does not abort the job.
"""

from __future__ import annotations

import logging

from django.core.management.base import BaseCommand
from django.db import transaction

from apps.parsing import default_parser
from apps.wishlists.models import WishItem
from apps.wishlists.services.offers import upsert_offer_from_parse

logger = logging.getLogger(__name__)


class Command(BaseCommand):
    help = "Refresh offer prices/stock from source URLs and recount is_best."

    def add_arguments(self, parser):
        parser.add_argument(
            "--limit",
            type=int,
            default=0,
            help="Max items to process (0 = all)",
        )

    def handle(self, *args, **options):
        qs = (
            WishItem.objects.exclude(source_url__isnull=True)
            .exclude(source_url="")
            .prefetch_related("offers")
            .order_by("updated_at")
        )
        limit = options["limit"]
        if limit and limit > 0:
            qs = qs[:limit]

        ok_count = 0
        skip_count = 0
        fail_count = 0

        for item in qs.iterator(chunk_size=50):
            url = item.source_url
            if not url:
                # try best / first offer url
                offer = item.offers.order_by("-is_best", "created_at").first()
                url = offer.url if offer else None
            if not url:
                skip_count += 1
                continue

            try:
                with transaction.atomic():
                    parsed = default_parser.parse(url)
                    if parsed.needs_manual and not parsed.price and not parsed.title:
                        logger.info(
                            "refresh skip (needs_manual) item=%s url=%s",
                            item.id,
                            url,
                        )
                        skip_count += 1
                        continue
                    upsert_offer_from_parse(item, parsed.to_dict())
                    if parsed.image_url and not item.image_url:
                        item.image_url = parsed.image_url
                        item.save(update_fields=["image_url", "updated_at"])
                ok_count += 1
            except Exception:  # noqa: BLE001 - never abort whole job
                fail_count += 1
                logger.exception("refresh_prices failed for item=%s", item.id)
                self.stderr.write(self.style.WARNING(f"skip fail item={item.id}"))

        msg = f"refresh_prices done: ok={ok_count} skip={skip_count} fail={fail_count}"
        self.stdout.write(self.style.SUCCESS(msg))
        logger.info(msg)
