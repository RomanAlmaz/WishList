"""Fetch Ozon product pages via headless Chrome (site blocks plain HTTP)."""

from __future__ import annotations

import logging
import re
import time
from dataclasses import dataclass
from threading import Lock

logger = logging.getLogger(__name__)

_LOCK = Lock()
_DRIVER = None


@dataclass
class OzonPageData:
    title: str | None
    price: str | None
    image_url: str | None
    html: str


def _chrome_options():
    from selenium.webdriver.chrome.options import Options

    opts = Options()
    opts.add_argument("--headless=new")
    opts.add_argument("--disable-blink-features=AutomationControlled")
    opts.add_argument("--window-size=1400,1000")
    opts.add_argument("--lang=ru-RU")
    opts.add_argument("--disable-gpu")
    opts.add_argument("--no-sandbox")
    opts.add_argument("--disable-dev-shm-usage")
    opts.add_argument(
        "--user-agent=Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
    )
    # Prefer installed Chrome
    for path in (
        r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Google\Chrome\Application\chrome.exe",
        r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
        r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    ):
        from pathlib import Path

        if Path(path).exists():
            opts.binary_location = path
            break
    return opts


def _get_driver():
    global _DRIVER
    if _DRIVER is not None:
        return _DRIVER
    from selenium import webdriver

    _DRIVER = webdriver.Chrome(options=_chrome_options())
    return _DRIVER


def _shutdown_driver() -> None:
    global _DRIVER
    if _DRIVER is not None:
        try:
            _DRIVER.quit()
        except Exception:  # noqa: BLE001
            pass
        _DRIVER = None


def _extract_title(html: str) -> str | None:
    m = re.search(
        r'property=["\']og:title["\']\s+content=["\']([^"\']+)',
        html,
        re.I,
    )
    if m:
        return m.group(1).strip()
    m = re.search(r"<title>([^<]+)</title>", html, re.I)
    if m:
        t = m.group(1).strip()
        t = re.sub(r"\s*купить.*$", "", t, flags=re.I).strip()
        if t and "нет соединения" not in t.lower() and "antibot" not in t.lower():
            return t
    return None


def _extract_image(html: str) -> str | None:
    m = re.search(
        r'property=["\']og:image["\']\s+content=["\']([^"\']+)',
        html,
        re.I,
    )
    if m:
        return m.group(1).strip()
    imgs = re.findall(r'https://ir\.ozone\.ru/[^"\'\s>]+', html)
    for u in imgs:
        if "abt-challenge" in u or "warn.png" in u:
            continue
        return u
    return None


def _parse_money(raw: str) -> int | None:
    digits = re.sub(r"[^\d]", "", raw or "")
    if not digits:
        return None
    try:
        value = int(digits)
    except ValueError:
        return None
    if 500 <= value <= 5_000_000:
        return value
    return None


def _extract_price(html: str) -> str | None:
    """Prefer Ozon Card price (green main PDP price), else best fallback."""
    # widget state often HTML-escaped: &quot;cardPrice&quot;:&quot;35 586 ₽&quot;
    for pat in (
        r'(?:&quot;|["\'])cardPrice(?:&quot;|["\'])\s*:\s*(?:&quot;|["\'])([^"\'&<]+)',
        r'"cardPrice"\s*:\s*"?(?P<p>\d[\d\s\u00a0\u2009]*)"?',
    ):
        m = re.search(pat, html, re.I)
        if m:
            value = _parse_money(m.group(1))
            if value is not None:
                return str(value)

    candidates: list[int] = []
    patterns = (
        r'"price"\s*:\s*"?(?P<p>\d{3,7})"?',
        r'"finalPrice"\s*:\s*"?(?P<p>\d{3,7})"?',
        r'"priceMs"\s*:\s*"?(?P<p>\d{3,7})"?',
        r'data-price=["\'](?P<p>\d{3,7})["\']',
        r'itemprop=["\']price["\']\s+content=["\'](?P<p>\d+(?:[.,]\d+)?)["\']',
    )
    for pat in patterns:
        for m in re.finditer(pat, html):
            value = _parse_money(m.group("p"))
            if value is not None:
                candidates.append(value)

    for m in re.finditer(
        r"(?<!\d)(\d{1,3}(?:[ \u00a0\u2009]\d{3})+|\d{4,6})\s*(?:₽|&#8381;|руб)",
        html,
    ):
        value = _parse_money(m.group(1))
        if value is not None:
            candidates.append(value)

    if not candidates:
        return None

    from collections import Counter

    counts = Counter(candidates)
    common = sorted(counts)
    multi = [c for c in common if counts[c] >= 2]
    price = multi[0] if multi else common[0]
    return str(price)


def fetch_ozon_page(url: str, *, timeout_sec: float = 25.0) -> OzonPageData | None:
    """
    Load Ozon product URL in headless Chrome.
    Returns None if Chrome/Selenium unavailable or page is antibot/empty.
    """
    with _LOCK:
        try:
            driver = _get_driver()
        except Exception:  # noqa: BLE001
            logger.exception("Chrome/Selenium not available for Ozon")
            _shutdown_driver()
            return None

        html = ""
        try:
            driver.set_page_load_timeout(timeout_sec)
            driver.get(url)
            deadline = time.time() + timeout_sec
            while time.time() < deadline:
                html = driver.page_source or ""
                if len(html) > 50_000 and _extract_title(html):
                    # give widgets a moment to hydrate price
                    time.sleep(2.5)
                    html = driver.page_source or html
                    break
                time.sleep(0.5)
            else:
                html = driver.page_source or html
        except Exception:  # noqa: BLE001
            logger.exception("Ozon browser fetch failed for %s", url)
            _shutdown_driver()
            return None

        title = _extract_title(html)
        if not title or "нет соединения" in title.lower() or "antibot" in title.lower():
            logger.info("Ozon page looks empty/blocked for %s", url)
            return None

        return OzonPageData(
            title=title,
            price=_extract_price(html),
            image_url=_extract_image(html),
            html=html,
        )
