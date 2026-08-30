"""Marketplace adapter base + OpenGraph helpers (stdlib html.parser)."""

from __future__ import annotations

import html as html_lib
import re
from abc import ABC, abstractmethod
from html.parser import HTMLParser
from urllib.parse import urlparse

from apps.parsing.types import ParsedProduct, fallback, success


class MetaCollector(HTMLParser):
    """Collect og:/twitter:/meta name=description and <title>."""

    def __init__(self) -> None:
        super().__init__()
        self.metas: dict[str, str] = {}
        self.title: str | None = None
        self._in_title = False
        self._title_chunks: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        ad = {k.lower(): (v or "") for k, v in attrs}
        if tag.lower() == "meta":
            prop = ad.get("property") or ad.get("name") or ""
            content = ad.get("content", "")
            if prop and content:
                self.metas[prop.lower()] = content.strip()
        elif tag.lower() == "title":
            self._in_title = True
            self._title_chunks = []

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() == "title" and self._in_title:
            self._in_title = False
            text = "".join(self._title_chunks).strip()
            if text:
                self.title = html_lib.unescape(text)

    def handle_data(self, data: str) -> None:
        if self._in_title:
            self._title_chunks.append(data)


def extract_open_graph(html: str) -> dict[str, str | None]:
    parser = MetaCollector()
    try:
        parser.feed(html)
    except Exception:  # noqa: BLE001 - never break job on bad HTML
        pass
    metas = parser.metas
    title = (
        metas.get("og:title")
        or metas.get("twitter:title")
        or parser.title
    )
    image = metas.get("og:image") or metas.get("twitter:image")
    description = metas.get("og:description") or metas.get("description")
    price = (
        metas.get("product:price:amount")
        or metas.get("og:price:amount")
        or metas.get("price")
    )
    currency = (
        metas.get("product:price:currency")
        or metas.get("og:price:currency")
        or "RUB"
    )
    availability = (metas.get("product:availability") or metas.get("og:availability") or "").lower()
    stock = "unknown"
    if "instock" in availability.replace("_", "") or "in stock" in availability:
        stock = "in_stock"
    elif "outofstock" in availability.replace("_", "") or "out of stock" in availability:
        stock = "out_of_stock"

    # JSON-LD price fallback (lightweight regex)
    if not price:
        m = re.search(
            r'"price"\s*:\s*"?(?P<p>[\d]+(?:[.,]\d+)?)"?',
            html,
            re.IGNORECASE,
        )
        if m:
            price = m.group("p").replace(",", ".")

    return {
        "title": title,
        "image_url": image,
        "description": description,
        "price": price,
        "currency": currency.upper() if currency else "RUB",
        "stock_status": stock,
    }


def normalize_price(raw: str | None) -> str | None:
    if not raw:
        return None
    cleaned = re.sub(r"[^\d.,]", "", raw.replace("\u00a0", "").replace(" ", ""))
    if not cleaned:
        return None
    if "," in cleaned and "." in cleaned:
        cleaned = cleaned.replace(",", "")
    elif "," in cleaned:
        cleaned = cleaned.replace(",", ".")
    return cleaned


class MarketplaceAdapter(ABC):
    marketplace: str = "other"

    @abstractmethod
    def matches(self, url: str) -> bool:
        ...

    @abstractmethod
    def parse(self, url: str, html: str | None) -> ParsedProduct:
        ...

    def host(self, url: str) -> str:
        return (urlparse(url).hostname or "").lower()


class GenericOpenGraphAdapter(MarketplaceAdapter):
    marketplace = "other"

    def matches(self, url: str) -> bool:
        return True

    def parse(self, url: str, html: str | None) -> ParsedProduct:
        if not html:
            return fallback(url, marketplace=self.marketplace)
        data = extract_open_graph(html)
        title = data.get("title")
        price = normalize_price(data.get("price"))
        if not title:
            return fallback(
                url,
                marketplace=self.marketplace,
                image_url=data.get("image_url"),
                price=price,
                currency=data.get("currency"),
            )
        return success(
            url,
            title=title,
            price=price,
            currency=data.get("currency") or "RUB",
            image_url=data.get("image_url"),
            stock_status=data.get("stock_status") or "unknown",
            marketplace=self.marketplace,
        )
