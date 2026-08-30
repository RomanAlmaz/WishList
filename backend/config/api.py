"""Django Ninja API entry - routers, unified error shape."""

from __future__ import annotations

import logging

from ninja import NinjaAPI
from ninja.errors import AuthenticationError, ValidationError as NinjaValidationError

from apps.accounts.api import router as auth_router
from apps.wishlists.api import me_router, public_router
from apps.wishlists.services.errors import ApiError

logger = logging.getLogger(__name__)

# CSRF: django-ninja checks it via cookie auth (APIKeyCookie csrf=True),
# not NinjaAPI(csrf=...). Owner routes use django_auth; anonymous mutating
# routes use csrf_guard. Frontend: GET /api/auth/csrf then X-CSRFToken.
api = NinjaAPI(
    title="WishList API",
    version="1.0.0",
    urls_namespace="api",
)


def _error_body(code: str, message_key: str) -> dict:
    return {"error": {"code": code, "message_key": message_key}}


@api.exception_handler(ApiError)
def handle_api_error(request, exc: ApiError):
    return api.create_response(
        request,
        _error_body(exc.code, exc.message_key),
        status=exc.status,
    )


@api.exception_handler(AuthenticationError)
def handle_auth_error(request, exc):
    return api.create_response(
        request,
        _error_body("UNAUTHORIZED", "errors.unauthorized"),
        status=401,
    )


@api.exception_handler(NinjaValidationError)
def handle_validation_error(request, exc):
    return api.create_response(
        request,
        _error_body("VALIDATION_ERROR", "errors.validation"),
        status=400,
    )


@api.exception_handler(Exception)
def handle_unexpected(request, exc):
    logger.exception("Unhandled API error")
    return api.create_response(
        request,
        _error_body("SERVER_ERROR", "errors.server"),
        status=500,
    )


api.add_router("/auth", auth_router)
api.add_router("/me", me_router)
api.add_router("/public", public_router)
