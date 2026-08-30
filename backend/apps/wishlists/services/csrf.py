"""CSRF gate for cookie clients (Next same-origin /api rewrite)."""

from __future__ import annotations

from typing import Any, Optional

from django.http import HttpRequest
from ninja.security.apikey import APIKeyCookie


class CsrfCookieAuth(APIKeyCookie):
    """
    Enforce CSRF on mutating requests (django-ninja SessionAuth path).
    Allows anonymous users - for register/login and public reserve/release.
    Owner routes use django_auth (also csrf=True by default).
    """

    param_name = "sessionid"

    def authenticate(self, request: HttpRequest, key: Optional[str]) -> Any:
        if request.user.is_authenticated:
            return request.user
        return True


# Shared instance - csrf check runs in APIKeyCookie._get_key
csrf_guard = CsrfCookieAuth(csrf=True)
