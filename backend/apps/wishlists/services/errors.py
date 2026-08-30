"""API error helpers - unified { error: { code, message_key } } shape."""

from __future__ import annotations


class ApiError(Exception):
    """Business / HTTP-mapped API error."""

    def __init__(self, code: str, message_key: str, status: int = 400) -> None:
        self.code = code
        self.message_key = message_key
        self.status = status
        super().__init__(code)


def validation_error() -> ApiError:
    return ApiError("VALIDATION_ERROR", "errors.validation", 400)


def parse_failed() -> ApiError:
    return ApiError("PARSE_FAILED", "errors.parse_failed", 400)


def unauthorized() -> ApiError:
    return ApiError("UNAUTHORIZED", "errors.unauthorized", 401)


def forbidden() -> ApiError:
    return ApiError("FORBIDDEN", "errors.forbidden", 403)


def not_your_reservation() -> ApiError:
    return ApiError("NOT_YOUR_RESERVATION", "errors.not_your_reservation", 403)


def not_found() -> ApiError:
    return ApiError("NOT_FOUND", "errors.not_found", 404)


def item_reserved() -> ApiError:
    return ApiError("ITEM_RESERVED", "errors.item_reserved", 409)


def email_taken() -> ApiError:
    return ApiError("EMAIL_TAKEN", "errors.email_taken", 409)


def rate_limited() -> ApiError:
    return ApiError("RATE_LIMITED", "errors.rate_limited", 429)


def server_error() -> ApiError:
    return ApiError("SERVER_ERROR", "errors.server", 500)
