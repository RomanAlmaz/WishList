"""Steam store adapter."""

from __future__ import annotations

import re

from apps.parsing.adapters.base import (
    MarketplaceAdapter,
    extract_open_graph,
    normalize_price,
)
from apps.parsing.types import ParsedProduct, fallback, success


class SteamAdapter(MarketplaceAdapter):
    marketplace = "steam"

    def matches(self, url: str) -> bool:
        host = self.host(url)
        return "steampowered.com" in host or host.endswith("steamcommunity.com")

    def parse(self, url: str, html: str | None) -> ParsedProduct:
        if not html:
            return fallback(url, marketplace=self.marketplace)

        data = extract_open_graph(html)
        title = data.get("title")
        price = normalize_price(data.get("price"))
        image = data.get("image_url")
        stock = "in_stock"
        currency = data.get("currency") or "RUB"

        if not price:
            m = re.search(
                r'data-price-final="(?P<p>\d+)"',
                html,
            )
            if m:
                # Steam prices often in minor units
                val = int(m.group("p"))
                price = f"{val / 100:.2f}"
            else:
                m2 = re.search(
                    r'class="[^"]*game_purchase_price[^"]*"[^>]*>\s*(?P<p>[^<]+)',
                    html,
                )
                if m2:
                    price = normalize_price(m2.group("p"))

        if not title:
            return fallback(
                url,
                marketplace=self.marketplace,
                price=price,
                currency=currency,
                image_url=image,
            )

        return success(
            url,
            title=title,
            price=price,
            currency=currency,
            image_url=image,
            stock_status=stock,
            marketplace=self.marketplace,
        )
