"""Yandex Market adapter - card pages + deferred OG meta (product shell has none)."""

from __future__ import annotations

import json
import logging
import re
import urllib.parse
from collections import Counter

from apps.parsing.adapters.base import MarketplaceAdapter, normalize_price
from apps.parsing.http_fetch import fetch_html
from apps.parsing.types import ParsedProduct, fallback, success

logger = logging.getLogger(__name__)

_PLACEHOLDER_IMG = re.compile(
    r"big-box\.png|get-marketcms|/favicon|yastatic\.net/market-export",
    re.I,
)


def extract_product_id(url: str) -> str | None:
    m = re.search(
        r"/(?:product--|card/|product/)(?:[a-z0-9\-]+/)?(\d{6,})",
        url,
        re.I,
    )
    if m:
        return m.group(1)
    m = re.search(r"[?&](?:sku|productId|modelId|marketSku)=(\d{6,})", url, re.I)
    return m.group(1) if m else None


def extract_slug(url: str) -> str | None:
    m = re.search(r"/product--([a-z0-9\-]+)/\d+", url, re.I)
    if m:
        return m.group(1)
    m = re.search(r"/card/([a-z0-9\-]+)/\d+", url, re.I)
    return m.group(1) if m else None


def title_from_slug(slug: str | None) -> str | None:
    if not slug:
        return None
    words = [w for w in slug.replace("_", "-").split("-") if w]
    if not words:
        return None
    return " ".join(w.upper() if w.isdigit() else w[:1].upper() + w[1:] for w in words)


def card_url(slug: str, product_id: str) -> str:
    return f"https://market.yandex.ru/card/{slug}/{product_id}"


def _is_bad_image(url: str | None) -> bool:
    if not url:
        return True
    return bool(_PLACEHOLDER_IMG.search(url))


def _extract_deferred_meta(html: str) -> dict[str, str]:
    metas: dict[str, str] = {}
    for m in re.finditer(r"deferredMetaGenerator\((\[.*?\])\)", html, re.S):
        try:
            arr = json.loads(m.group(1))
        except json.JSONDecodeError:
            continue
        if not isinstance(arr, list):
            continue
        for node in arr:
            if not isinstance(node, dict):
                continue
            attrs = node.get("attrs") or {}
            prop = (attrs.get("property") or attrs.get("name") or "").lower()
            content = (attrs.get("content") or "").strip()
            if prop and content and prop not in metas:
                metas[prop] = content
    return metas


def _extract_document_title(html: str) -> str | None:
    m = re.search(r'document\.title\s*=\s*"([^"]+)"', html)
    if not m:
        return None
    title = m.group(1).strip()
    title = re.sub(r"\s*[—\-–]\s*купить.*$", "", title, flags=re.I).strip()
    title = re.sub(r"\s+на Яндекс\s*Маркете.*$", "", title, flags=re.I).strip()
    if not title or title.lower() in {"яндекс маркет", "яндекс\xa0маркет"}:
        return None
    if "нет такой страницы" in title.lower():
        return None
    return title


def _clean_title(title: str | None) -> str | None:
    if not title:
        return None
    t = title.replace("\xa0", " ").strip()
    t = re.sub(r"\s*[—\-–]\s*купить.*$", "", t, flags=re.I).strip()
    t = re.sub(r"\s+на Яндекс\s*Маркете.*$", "", t, flags=re.I).strip()
    if not t or t.lower() in {"яндекс маркет", "яндекс маркет"}:
        return None
    if "нет такой страницы" in t.lower():
        return None
    return t


def _extract_price(html: str) -> str | None:
    # Prefer schema.org Offer on the card itself.
    schema = [
        int(m.group(1))
        for m in re.finditer(
            r'"price"\s*:\s*(\d{3,8})\s*,\s*"priceCurrency"\s*:\s*"RUB"',
            html,
        )
    ]
    schema = [c for c in schema if 100 <= c <= 5_000_000]
    if schema:
        return normalize_price(str(Counter(schema).most_common(1)[0][0]))

    fmts = [
        int(m.group(1))
        for m in re.finditer(r'"valueFmt"\s*:\s*"(\d{3,8})"', html)
    ]
    fmts = [c for c in fmts if 100 <= c <= 5_000_000]
    if fmts:
        return normalize_price(str(Counter(fmts).most_common(1)[0][0]))

    values = [
        int(m.group(1))
        for m in re.finditer(r'"value"\s*:\s*"(\d{3,8})"', html)
    ]
    values = [c for c in values if 100 <= c <= 5_000_000]
    if not values:
        return None
    # Drop one-off accessory prices: keep values that repeat often.
    counts = Counter(values)
    frequent = [c for c, n in counts.items() if n >= 3]
    pool = frequent or values
    return normalize_price(str(Counter(pool).most_common(1)[0][0]))


def _extract_itemlist_hit(html: str, product_id: str | None) -> dict[str, str | None]:
    marker = '"@type":"ItemList"'
    i = html.find(marker)
    if i < 0:
        return {}
    start = html.rfind("{", 0, i)
    depth = 0
    end = None
    for j in range(start, len(html)):
        if html[j] == "{":
            depth += 1
        elif html[j] == "}":
            depth -= 1
            if depth == 0:
                end = j + 1
                break
    if end is None:
        return {}
    try:
        data = json.loads(html[start:end])
    except json.JSONDecodeError:
        return {}
    els = data.get("itemListElement") or []
    hit = None
    for el in els:
        item = (el or {}).get("item") or {}
        url = item.get("url") or ""
        if product_id and product_id in url:
            hit = item
            break
    if hit is None and els:
        hit = (els[0] or {}).get("item") or {}
    if not hit:
        return {}
    offers = hit.get("offers") or {}
    price = offers.get("price")
    return {
        "title": hit.get("name"),
        "image_url": hit.get("image"),
        "price": str(price) if price is not None else None,
    }


def _parse_card_html(html: str, product_id: str | None) -> dict[str, str | None]:
    meta = _extract_deferred_meta(html)
    title = _clean_title(
        meta.get("og:title")
        or meta.get("twitter:title")
        or _extract_document_title(html)
    )
    image = meta.get("og:image") or meta.get("twitter:image")
    if image and image.startswith("//"):
        image = "https:" + image
    if _is_bad_image(image):
        image = None

    price = _extract_price(html)
    if not title or not image or not price:
        listed = _extract_itemlist_hit(html, product_id)
        title = title or _clean_title(listed.get("title"))
        if not image and not _is_bad_image(listed.get("image_url")):
            image = listed.get("image_url")
        if not price and listed.get("price"):
            price = normalize_price(listed.get("price"))

    return {"title": title, "image_url": image, "price": price}


class YandexMarketAdapter(MarketplaceAdapter):
    marketplace = "yandex_market"

    def matches(self, url: str) -> bool:
        host = self.host(url)
        return any(
            h in host
            for h in ("market.yandex.", "market.ya.ru", "pokupki.market.yandex")
        )

    def parse(self, url: str, html: str | None) -> ParsedProduct:
        product_id = extract_product_id(url)
        slug = extract_slug(url)

        # Prefer /card/… — product-- pages often SSR as empty shell / 404.
        pages: list[str] = []
        if slug and product_id:
            pages.append(card_url(slug, product_id))
        pages.append(url)

        parsed: dict[str, str | None] = {}
        for page_url in pages:
            page_html = html if page_url == url and html else fetch_html(page_url)
            if not page_html:
                continue
            parsed = _parse_card_html(page_html, product_id)
            if parsed.get("title") and (
                parsed.get("image_url") or parsed.get("price")
            ):
                break

        # Last resort: search by slug / id, take ItemList hit
        if not parsed.get("title") or not parsed.get("image_url"):
            query = slug.replace("-", " ") if slug else (product_id or "")
            if query:
                search_url = (
                    "https://market.yandex.ru/search?text="
                    + urllib.parse.quote(query)
                )
                search_html = fetch_html(search_url)
                if search_html:
                    listed = _extract_itemlist_hit(search_html, product_id)
                    parsed = {
                        "title": parsed.get("title")
                        or _clean_title(listed.get("title")),
                        "image_url": parsed.get("image_url")
                        if not _is_bad_image(parsed.get("image_url"))
                        else listed.get("image_url"),
                        "price": parsed.get("price")
                        or normalize_price(listed.get("price")),
                    }

        title = parsed.get("title") or title_from_slug(slug)
        price = parsed.get("price")
        image = parsed.get("image_url")
        if _is_bad_image(image):
            image = None

        if not title:
            logger.info("Yandex Market parse failed for %s", url)
            return fallback(url, marketplace=self.marketplace)

        return success(
            url,
            title=title,
            price=price,
            currency="RUB",
            image_url=image,
            stock_status="in_stock" if price else "unknown",
            marketplace=self.marketplace,
        )
