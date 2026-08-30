"""Auth API - register / login / logout / me (session cookie)."""

from __future__ import annotations

from django.contrib.auth import authenticate, get_user_model, login, logout
from django.contrib.auth.password_validation import validate_password
from django.core.exceptions import ValidationError as DjangoValidationError
from django.middleware.csrf import get_token
from django.views.decorators.csrf import ensure_csrf_cookie
from ninja import Router
from ninja.decorators import decorate_view
from ninja.security import django_auth

from apps.accounts.schemas import (
    LoginIn,
    OkResponse,
    RegisterIn,
    UserOut,
    UserResponse,
)
from apps.wishlists.services.csrf import csrf_guard
from apps.wishlists.services.errors import (
    email_taken,
    unauthorized,
    validation_error,
)

User = get_user_model()
router = Router(tags=["auth"])


def _user_out(user) -> UserOut:
    return UserOut(id=str(user.id), email=user.email)


@router.get("/csrf", response={200: OkResponse})
@decorate_view(ensure_csrf_cookie)
def csrf_cookie(request):
    """
    Set csrftoken cookie for Next same-origin /api rewrite.
    Call once before mutating requests; send X-CSRFToken header from cookie.
    """
    get_token(request)  # force cookie value into response
    return {"ok": True}


@router.post("/register", auth=csrf_guard, response={200: UserResponse})
def register(request, payload: RegisterIn):
    email = payload.email.strip().lower()
    if User.objects.filter(email__iexact=email).exists():
        raise email_taken()

    try:
        validate_password(payload.password)
    except DjangoValidationError:
        raise validation_error() from None

    user = User.objects.create_user(email=email, password=payload.password)
    login(request, user)
    return {"user": _user_out(user)}


@router.post("/login", auth=csrf_guard, response={200: UserResponse})
def login_view(request, payload: LoginIn):
    email = payload.email.strip().lower()
    user = authenticate(request, email=email, password=payload.password)
    if user is None:
        from apps.wishlists.services.errors import ApiError

        raise ApiError("UNAUTHORIZED", "errors.login_failed", 401)

    login(request, user)
    return {"user": _user_out(user)}


@router.post("/logout", auth=django_auth, response={200: OkResponse})
def logout_view(request):
    logout(request)
    return {"ok": True}


@router.get("/me", auth=django_auth, response={200: UserResponse})
def me(request):
    if not request.user.is_authenticated:
        raise unauthorized()
    return {"user": _user_out(request.user)}
