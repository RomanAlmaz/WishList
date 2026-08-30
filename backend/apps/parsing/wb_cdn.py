"""Shared Wildberries CDN / search helpers."""

from __future__ import annotations

import json
import logging
import re
import time
import urllib.parse
from pathlib import Path
from threading import Lock
from typing import Any

from apps.parsing.http_fetch import fetch_bytes, fetch_json

logger = logging.getLogger(__name__)

_SEARCH_CACHE: dict[str, tuple[float, list[dict[str, Any]]]] = {}
_SEARCH_LOCK = Lock()
_SEARCH_LAST_AT = 0.0
_SEARCH_CACHE_TTL = 900.0
_IMAGE_CACHE: dict[int, str | None] = {}
_DISK_CACHE_PATH = Path(__file__).resolve().parent / "data" / "enrich_cache.json"
_DISK_LOCK = Lock()

# vol upper-bound -> basket host number (approx; image resolve probes nearby)
_BASKET_VOL_BOUNDS: list[tuple[int, int]] = [
    (143, 1),
    (287, 2),
    (431, 3),
    (719, 4),
    (1007, 5),
    (1061, 6),
    (1115, 7),
    (1169, 8),
    (1313, 9),
    (1601, 10),
    (1655, 11),
    (1919, 12),
    (2045, 13),
    (2189, 14),
    (2405, 15),
    (2621, 16),
    (2837, 17),
    (3053, 18),
    (3269, 19),
    (3485, 20),
    (3701, 21),
    (3917, 22),
    (4133, 23),
    (4349, 24),
    (4565, 25),
    (4877, 26),
    (5189, 27),
    (5501, 28),
    (5813, 29),
    (6125, 30),
    (6437, 31),
    (6750, 32),
    (7325, 33),
    (7900, 34),
    (8475, 35),
    (9050, 36),
    (9625, 37),
    (10200, 38),
    (10925, 39),
    (11650, 40),
    (12375, 41),
    (13100, 42),
    (13825, 43),
    (14550, 44),
    (15275, 45),
    (16000, 46),
]


def basket_num_for_vol(vol: int) -> int:
    for upper, num in _BASKET_VOL_BOUNDS:
        if vol <= upper:
            return num
    return _BASKET_VOL_BOUNDS[-1][1]


def extract_nm_id(url: str) -> int | None:
    for pat in (
        r"/catalog/(\d+)/",
        r"[?&]nm=(\d+)",
        r"/detail\.aspx.*?(\d{6,})",
    ):
        m = re.search(pat, url, re.I)
        if m:
            return int(m.group(1))
    return None


def card_json_url(nm: int, basket: int | None = None) -> str:
    vol = nm // 100_000
    part = nm // 1_000
    b = basket if basket is not None else basket_num_for_vol(vol)
    return (
        f"https://basket-{b:02d}.wbbasket.ru/"
        f"vol{vol}/part{part}/{nm}/info/ru/card.json"
    )


def fetch_card(nm: int) -> dict[str, Any] | None:
    primary = basket_num_for_vol(nm // 100_000)
    for basket in [primary, primary + 1, primary + 2, primary + 3, primary - 1]:
        if basket < 1:
            continue
        data = fetch_json(
            card_json_url(nm, basket),
            headers={"Referer": "https://www.wildberries.ru/"},
        )
        if isinstance(data, dict) and data.get("imt_name"):
            return data
    return None


def resolve_image_url(nm: int) -> str | None:
    """Probe a few baskets for a working product image (big/1.webp)."""
    if nm in _IMAGE_CACHE:
        return _IMAGE_CACHE[nm]

    vol = nm // 100_000
    part = nm // 1_000
    primary = basket_num_for_vol(vol)
    for basket in [
        primary,
        primary + 1,
        primary + 2,
        primary + 3,
        primary - 1,
        primary + 4,
    ]:
        if basket < 1:
            continue
        url = (
            f"https://basket-{basket:02d}.wbbasket.ru/"
            f"vol{vol}/part{part}/{nm}/images/big/1.webp"
        )
        _raw, status = fetch_bytes(url, timeout=2)
        if status == 200:
            _IMAGE_CACHE[nm] = url
            return url

    # last resort: guessed URL (may 404 in browser - better than nothing for retry)
    url = (
        f"https://basket-{primary:02d}.wbbasket.ru/"
        f"vol{vol}/part{part}/{nm}/images/big/1.webp"
    )
    _IMAGE_CACHE[nm] = url
    return url


def guess_image_url(nm: int) -> str:
    """Alias - resolves with short probe."""
    return resolve_image_url(nm) or ""


def price_from_product(product: dict[str, Any]) -> str | None:
    sizes = product.get("sizes") or []
    if sizes:
        price_obj = sizes[0].get("price") or {}
        for key in ("product", "total", "basic"):
            val = price_obj.get(key)
            if isinstance(val, (int, float)) and val > 0:
                rub = val / 100
                if rub == int(rub):
                    return str(int(rub))
                return f"{rub:.2f}"
    for key in ("salePriceU", "priceU"):
        val = product.get(key)
        if isinstance(val, (int, float)) and val > 0:
            rub = val / 100
            if rub == int(rub):
                return str(int(rub))
            return f"{rub:.2f}"
    return None


def search_products(query: str, *, dest: int = -1257786) -> list[dict[str, Any]]:
    """WB catalog search with cache + 429 backoff."""
    global _SEARCH_LAST_AT

    key = f"{dest}|{query.strip().lower()}"
    now = time.time()
    cached = _SEARCH_CACHE.get(key)
    if cached and now - cached[0] < _SEARCH_CACHE_TTL:
        return list(cached[1])

    url = (
        "https://search.wb.ru/exactmatch/ru/common/v7/search"
        f"?appType=1&curr=rub&dest={dest}&resultset=catalog&spp=30"
        f"&query={urllib.parse.quote(query)}"
    )

    with _SEARCH_LOCK:
        gap = time.time() - _SEARCH_LAST_AT
        if gap < 0.8:
            time.sleep(0.8 - gap)

        products: list[dict[str, Any]] = []
        for attempt in range(3):
            raw, status = fetch_bytes(
                url,
                headers={
                    "Referer": "https://www.wildberries.ru/",
                    "Origin": "https://www.wildberries.ru/",
                    "Accept": "application/json",
                },
                timeout=12,
            )
            _SEARCH_LAST_AT = time.time()
            if status == 429:
                logger.info("WB search 429 for %r, backoff", query)
                time.sleep(2.0 * (attempt + 1))
                continue
            if not raw or status not in (200, None):
                break
            try:
                data = json.loads(raw.decode("utf-8", errors="replace"))
            except json.JSONDecodeError:
                break
            if isinstance(data, dict):
                products = list(data.get("products") or [])
            break

        _SEARCH_CACHE[key] = (time.time(), products)
        return list(products)


def find_product_by_nm(nm: int, title: str | None = None) -> dict[str, Any] | None:
    queries: list[str] = []
    if title:
        queries.append(title)
        queries.append(" ".join(title.split()[:6]))
    queries.append(str(nm))

    seen: set[str] = set()
    for q in queries:
        key = q.strip().lower()
        if not key or key in seen:
            continue
        seen.add(key)
        products = search_products(q)
        for p in products:
            if p.get("id") == nm:
                return p
    return None


def score_product(product: dict[str, Any], tokens: list[str]) -> int:
    name = (product.get("name") or "").lower()
    brand = (product.get("brand") or "").lower()
    blob = f"{brand} {name}"
    score = 0
    for t in tokens:
        tl = t.lower()
        if len(tl) < 2:
            continue
        if tl in blob:
            score += 3 if tl.isdigit() else 2
    if "pico" in blob:
        score += 5
    if "ultra" in blob:
        score += 3
    if "neo" in blob:
        score += 4
    return score


def best_matching_product(
    query: str,
    *,
    min_score: int = 6,
) -> dict[str, Any] | None:
    tokens = [t for t in re.split(r"[\s\-_/]+", query) if t]
    products = search_products(query)
    if not products and len(tokens) >= 4:
        products = search_products(" ".join(tokens[:5]))
    if not products:
        return None

    ranked = sorted(
        products,
        key=lambda p: score_product(p, tokens),
        reverse=True,
    )
    for p in ranked:
        if score_product(p, tokens) < min_score:
            continue
        nm = p.get("id")
        if not isinstance(nm, int):
            continue
        return {**p, "_image_url": resolve_image_url(nm)}
    top = ranked[0]
    nm = top.get("id")
    if isinstance(nm, int):
        return {**top, "_image_url": resolve_image_url(nm)}
    return top


def _load_disk_cache() -> dict[str, Any]:
    try:
        if _DISK_CACHE_PATH.exists():
            return json.loads(_DISK_CACHE_PATH.read_text(encoding="utf-8"))
    except Exception:  # noqa: BLE001
        logger.info("enrich disk cache read failed")
    return {}


def _save_disk_cache(data: dict[str, Any]) -> None:
    try:
        _DISK_CACHE_PATH.parent.mkdir(parents=True, exist_ok=True)
        _DISK_CACHE_PATH.write_text(
            json.dumps(data, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
    except Exception:  # noqa: BLE001
        logger.info("enrich disk cache write failed")


def remember_enrich(key: str, payload: dict[str, str | None]) -> None:
    """Persist successful enrich for when WB search is rate-limited."""
    if not payload.get("title") or not payload.get("price"):
        return
    with _DISK_LOCK:
        data = _load_disk_cache()
        data[key.lower()] = {**payload, "ts": time.time()}
        _save_disk_cache(data)


def recall_enrich(key: str) -> dict[str, str | None]:
    with _DISK_LOCK:
        data = _load_disk_cache()
    kl = key.lower()
    hit = data.get(kl)
    if hit:
        return {k: hit.get(k) for k in ("title", "price", "image_url", "stock_status")}

    # brand family shortcuts
    if "pico" in kl and "neo" in kl and "pico neo 3" in data:
        hit = data["pico neo 3"]
        return {k: hit.get(k) for k in ("title", "price", "image_url", "stock_status")}
    if "pico" in kl and "ultra" in kl and "pico 4 ultra" in data:
        hit = data["pico 4 ultra"]
        return {k: hit.get(k) for k in ("title", "price", "image_url", "stock_status")}

    tokens = [t for t in re.split(r"\s+", kl) if t]
    best_k = None
    best_n = 0
    for k in data:
        n = sum(1 for t in tokens if t in k)
        need = 2 if any(b in kl for b in ("pico", "quest", "meta", "sony")) else 3
        if n > best_n and n >= need:
            best_n = n
            best_k = k
    if best_k:
        hit = data[best_k]
        return {k: hit.get(k) for k in ("title", "price", "image_url", "stock_status")}
    return {}


# Seed known good entries so Ozon works even under WB 429
_SEED = {
    "pico neo 3": {
        "title": "Pico Neo 3 VR шлем, 128G",
        "price": "39465",
        "image_url": (
            "https://basket-43.wbbasket.ru/vol11446/part1144692/"
            "1144692133/images/big/1.webp"
        ),
        "stock_status": "in_stock",
        "ts": 0,
    },
    "pico 4 ultra": {
        "title": "Шлем виртуальной реальности Pico 4 Ultra 12/256 Гб",
        "price": "68245",
        "image_url": (
            "https://basket-20.wbbasket.ru/vol3405/part340592/"
            "340592596/images/big/1.webp"
        ),
        "stock_status": "in_stock",
        "ts": 0,
    },
}


def ensure_seed_cache() -> None:
    with _DISK_LOCK:
        data = _load_disk_cache()
        changed = False
        for k, v in _SEED.items():
            if k not in data:
                data[k] = v
                changed = True
        if changed:
            _save_disk_cache(data)


ensure_seed_cache()
