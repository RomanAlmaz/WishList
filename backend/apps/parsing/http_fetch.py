"""HTTP fetch via stdlib urllib (MVP - no httpx required)."""

from __future__ import annotations

import json
import logging
import ssl
import urllib.error
import urllib.request
from http.cookiejar import CookieJar
from typing import Any, Final

logger = logging.getLogger(__name__)

USER_AGENT: Final = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/122.0.0.0 Safari/537.36"
)
TIMEOUT_SEC: Final = 15
MAX_BYTES: Final = 2_500_000


def _ssl_context() -> ssl.SSLContext:
    return ssl.create_default_context()


def _opener() -> urllib.request.OpenerDirector:
    jar = CookieJar()
    return urllib.request.build_opener(
        urllib.request.HTTPCookieProcessor(jar),
        urllib.request.HTTPSHandler(context=_ssl_context()),
    )


def fetch_bytes(
    url: str,
    *,
    headers: dict[str, str] | None = None,
    timeout: float = TIMEOUT_SEC,
) -> tuple[bytes | None, int | None]:
    """Return (body, http_status). body is None on network failure."""
    h = {
        "User-Agent": USER_AGENT,
        "Accept": "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
        "Accept-Language": "ru-RU,ru;q=0.9,en;q=0.8",
        "Cache-Control": "no-cache",
    }
    if headers:
        h.update(headers)
    req = urllib.request.Request(url, headers=h, method="GET")
    try:
        with _opener().open(req, timeout=timeout) as resp:
            return resp.read(MAX_BYTES), getattr(resp, "status", 200)
    except urllib.error.HTTPError as exc:
        try:
            body = exc.read(MAX_BYTES)
        except Exception:  # noqa: BLE001
            body = b""
        logger.info("fetch_bytes HTTP %s for %s", exc.code, url)
        return body or None, exc.code
    except (urllib.error.URLError, TimeoutError, OSError) as exc:
        logger.info("fetch_bytes failed for %s: %s", url, exc)
        return None, None


def fetch_html(url: str) -> str | None:
    """Return decoded HTML or None on failure / non-HTML antibot pages."""
    raw, status = fetch_bytes(url)
    if not raw or status not in (200, None):
        return None
    text = raw.decode("utf-8", errors="replace")
    low = text[:800].lower()
    if "antibot" in low or "access denied" in low:
        return None
    return text


def fetch_json(url: str, *, headers: dict[str, str] | None = None) -> Any | None:
    """GET JSON document or None."""
    h = {
        "Accept": "application/json,text/plain,*/*",
        "Referer": "https://www.wildberries.ru/",
        "Origin": "https://www.wildberries.ru/",
    }
    if headers:
        h.update(headers)
    raw, status = fetch_bytes(url, headers=h)
    if not raw or status not in (200, None):
        return None
    try:
        return json.loads(raw.decode("utf-8", errors="replace"))
    except json.JSONDecodeError:
        logger.info("fetch_json: invalid JSON for %s", url)
        return None
