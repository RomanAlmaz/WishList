"""Ozon adapter - headless Chrome for real title/price/photo (site blocks plain HTTP)."""

from __future__ import annotations

import logging
import re
import urllib.parse

from apps.parsing.adapters.base import MarketplaceAdapter, normalize_price
from apps.parsing.ozon_browser import fetch_ozon_page
from apps.parsing.types import ParsedProduct, fallback, success

logger = logging.getLogger(__name__)


def extract_product_id(url: str) -> str | None:
    m = re.search(r"/product/[^/?#]*?(\d{6,})", url, re.I)
    if m:
        return m.group(1)
    m = re.search(r"[?&]product_id=(\d+)", url, re.I)
    return m.group(1) if m else None


def title_from_slug(url: str) -> str | None:
    m = re.search(r"/product/([^/?#]+)", url, re.I)
    if not m:
        return None
    slug = urllib.parse.unquote(m.group(1))
    slug = re.sub(r"-?\d{6,}$", "", slug).strip("-")
    if not slug or len(slug) < 3:
        return None
    words = [w for w in slug.replace("_", "-").split("-") if w]
    if not words:
        return None
    pretty: list[str] = []
    for w in words:
        low = w.lower()
        if low in {"mr", "vr", "gb", "tb", "uhd", "hd", "led", "usb", "rgb"}:
            pretty.append(w.upper())
        elif w.isdigit():
            pretty.append(w)
        else:
            pretty.append(w[:1].upper() + w[1:].lower())
    return " ".join(pretty)


class OzonAdapter(MarketplaceAdapter):
    marketplace = "ozon"

    def matches(self, url: str) -> bool:
        host = self.host(url)
        return "ozon." in host or host.endswith("ozon.ru")

    def parse(self, url: str, html: str | None) -> ParsedProduct:
        # Real Ozon data via headless Chrome (plain HTTP is antibot 403)
        page = fetch_ozon_page(url)
        if page and page.title:
            title = page.title
            # strip trailing site suffix if any
            title = re.sub(r"\s*[—\-–]\s*купить.*$", "", title, flags=re.I).strip()
            title = re.sub(r"\s+на OZON.*$", "", title, flags=re.I).strip()
            price = normalize_price(page.price)
            image = page.image_url
            if title:
                return success(
                    url,
                    title=title,
                    price=price,
                    currency="RUB",
                    image_url=image,
                    stock_status="unknown" if price is None else "in_stock",
                    marketplace=self.marketplace,
                )

        # Fallback: slug only - do NOT invent WB prices (they are wrong for Ozon)
        slug_title = title_from_slug(url)
        logger.info("Ozon browser parse failed, slug fallback for %s", url)
        return fallback(
            url,
            marketplace=self.marketplace,
            title=slug_title,
            currency="RUB",
        )
