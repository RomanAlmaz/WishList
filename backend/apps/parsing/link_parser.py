"""LinkParser - pick marketplace adapter, fetch HTML, graceful fallback."""

from __future__ import annotations

import logging

from apps.parsing.adapters import (
    GenericOpenGraphAdapter,
    OzonAdapter,
    SteamAdapter,
    WildberriesAdapter,
    YandexMarketAdapter,
)
from apps.parsing.adapters.base import MarketplaceAdapter
from apps.parsing.http_fetch import fetch_html
from apps.parsing.types import ParsedProduct, fallback

logger = logging.getLogger(__name__)


class LinkParser:
    """
    Parse product URL into ParsedProduct.
    Never raises for parse failures - returns needs_manual=True fallback.
    """

    def __init__(self, adapters: list[MarketplaceAdapter] | None = None) -> None:
        self._adapters = adapters or [
            WildberriesAdapter(),
            OzonAdapter(),
            YandexMarketAdapter(),
            SteamAdapter(),
            GenericOpenGraphAdapter(),
        ]

    def pick_adapter(self, url: str) -> MarketplaceAdapter:
        for adapter in self._adapters:
            if adapter.matches(url):
                return adapter
        return self._adapters[-1]

    def parse(self, url: str) -> ParsedProduct:
        url = (url or "").strip()
        if not url or not url.startswith(("http://", "https://")):
            return fallback(url or "", marketplace=None)

        adapter = self.pick_adapter(url)
        try:
            # WB/Ozon/YM: adapters fetch via CDN / Chrome / card URL themselves
            if adapter.marketplace in ("wildberries", "ozon", "yandex_market"):
                html = None
            else:
                html = fetch_html(url)
            return adapter.parse(url, html)
        except Exception:  # noqa: BLE001
            logger.exception("LinkParser failed for %s via %s", url, adapter.marketplace)
            return fallback(url, marketplace=adapter.marketplace)


# module-level singleton for API / jobs
default_parser = LinkParser()
