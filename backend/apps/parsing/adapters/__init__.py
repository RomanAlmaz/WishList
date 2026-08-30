"""Marketplace adapters package."""

from apps.parsing.adapters.generic_og import GenericOpenGraphAdapter
from apps.parsing.adapters.ozon import OzonAdapter
from apps.parsing.adapters.steam import SteamAdapter
from apps.parsing.adapters.wildberries import WildberriesAdapter
from apps.parsing.adapters.yandex_market import YandexMarketAdapter

__all__ = [
    "WildberriesAdapter",
    "OzonAdapter",
    "YandexMarketAdapter",
    "SteamAdapter",
    "GenericOpenGraphAdapter",
]
