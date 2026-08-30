"""Wildberries adapter - public CDN card.json + search API (HTML often blocked)."""

from __future__ import annotations

import logging

from apps.parsing.adapters.base import MarketplaceAdapter, normalize_price
from apps.parsing import wb_cdn
from apps.parsing.types import ParsedProduct, fallback, success

logger = logging.getLogger(__name__)


class WildberriesAdapter(MarketplaceAdapter):
    marketplace = "wildberries"

    def matches(self, url: str) -> bool:
        host = self.host(url)
        return any(
            h in host
            for h in ("wildberries.ru", "wildberries.by", "wb.ru", "global.wildberries")
        )

    def parse(self, url: str, html: str | None) -> ParsedProduct:
        nm = wb_cdn.extract_nm_id(url)
        if not nm:
            return fallback(url, marketplace=self.marketplace)

        card = wb_cdn.fetch_card(nm)
        title = (card or {}).get("imt_name") if card else None
        image = wb_cdn.guess_image_url(nm)

        product = wb_cdn.find_product_by_nm(nm, title)
        price = wb_cdn.price_from_product(product) if product else None
        if product and not title:
            title = product.get("name")

        stock = "unknown"
        if product:
            sizes = product.get("sizes") or []
            stock = "in_stock" if sizes else "out_of_stock"

        if not title:
            logger.info("WB parse: no title for nm=%s", nm)
            return fallback(url, marketplace=self.marketplace, image_url=image)

        return success(
            url,
            title=title,
            price=normalize_price(price),
            currency="RUB",
            image_url=image,
            stock_status=stock,
            marketplace=self.marketplace,
        )
