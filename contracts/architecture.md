# Архитектура WishList

## Стек

- Backend: Python 3.12+, Django 5.x, **Django Ninja** (typed schemas, OpenAPI из коробки, меньше boilerplate чем DRF для MVP API)
- DB: PostgreSQL (prod), SQLite ok для local dev
- Frontend: Next.js (App Router) + HeroUI v3 (`@heroui/react` + `@heroui/styles`, Tailwind CSS v4)
- Auth: Django session / cookie-based (email + password), CSRF для mutating API
- Jobs: Django management command `refresh_prices` + system cron / `django-crontab` (MVP). Celery+beat - позже, когда появится Redis и нагрузка
- Парсинг: backend-сервис `LinkParser` + адаптеры маркетплейсов

### Почему Django Ninja, не DRF

- Эндпоинты и схемы в одном месте, строгая типизация
- Автогенерация OpenAPI для фронта
- Меньше слоёв (serializers / viewsets) на MVP

### Почему cron + management command, не Celery

- MVP без Redis и воркер-парка
- Один ежедневный job - достаточно cron
- Команда переиспользуема вручную и в CI
- Переход на Celery: обернуть ту же бизнес-логику в task

## Структура репо

```
WishList/
  backend/                 # Django project
    config/                # settings, urls, wsgi/asgi
    apps/
      accounts/            # User, auth
      wishlists/           # Wishlist, Item, Offer, Reservation
      parsing/             # LinkParser + adapters
    manage.py
    requirements.txt
  frontend/                # Next.js App Router
    app/                   # routes / pages
    components/            # reusable UI
    hooks/
    lib/                   # api client, cookies helpers
    styles/
  contracts/               # maestro contracts (этот каталог)
  content/                 # UI copy (labels, errors)
  .env.example
  README.md
```

## Доменные сущности

| Сущность | Назначение |
|----------|------------|
| User | владелец (email + password) |
| Wishlist | slug, birthday_date, background_color, owner |
| WishItem | title, image_url, source_url, notes, wishlist FK |
| Offer | цена, currency, stock_status, marketplace, url, is_best; привязка к WishItem |
| Reservation | wish_item, guest_token_hash, created_at; одна активная бронь на item |

## Auth владельца

- Регистрация / логин: email + password
- Сессия в httpOnly cookie
- Личный кабинет только для authenticated owner
- Публичные эндпоинты (`/{slug}`) - без логина

## Бронь гостя (cookies)

1. Гость жмёт «Забронировать» - backend создаёт `Reservation` с случайным `guest_token`, в ответе Set-Cookie `wl_reserve_<item_id>=<token>` (или один cookie-map)
2. Cookie: `HttpOnly`, `SameSite=Lax`, срок ~90 дней
3. Снятие брони: только если cookie token совпадает с hash в БД
4. Владелец видит «забронировано», но не кто; гость видит свою бронь по cookie
5. Фильтры публичной страницы: `all` / `reserved` / `free`

## Парсинг ссылок

```
LinkParser.parse(url) -> ParsedProduct | ParseFallback
```

- Адаптеры: Wildberries, Ozon, Yandex Market, Steam, GenericOpenGraph
- Успех: title, price, currency, image_url, stock_status, marketplace
- Fail: graceful fallback - фронт показывает форму ручного ввода с предзаполненным url
- Добавление item всегда создаёт минимум один Offer (из парса или ручных данных)

## Daily price refresh

- Command: `python manage.py refresh_prices`
- Для каждого WishItem с source_url / offers: перепарсить, обновить price и stock
- Пересчитать `is_best` Offer (мин. цена среди in_stock; если все out - мин. цена среди всех)
- Schedule: cron раз в сутки (например 04:00) или `django-crontab`
- Идемпотентность: повторный запуск безопасен

## Публичный slug

- Формат: 8-12 символов `[a-z0-9]`
- Генерация при создании wishlist, уникальный индекс
- URL: `/{slug}` на фронте; API: `/api/public/{slug}/...`

## Frontend принципы

- HeroUI v3: без HeroUIProvider, compound components, не v2 API
- Фон публичной страницы = `wishlist.background_color` владельца
- Один акцентный цвет в design tokens (не фиолетовый дефолт)
- Карточки товара - контейнеры взаимодействия (OK)
- Плотность: Linear / Things

## Принципы кода

- Контракты в `contracts/` - источник правды для агентов
- Copy только из `content/*` - фронт не хардкодит строки
- Парсеры изолированы в `backend/apps/parsing/` - API не знает про HTML
- Shared types для фронта: OpenAPI codegen или ручные типы в `frontend/lib/types.ts` (writer: frontend-2, backend-1 описывает в api.md)
