# Контракт API WishList

Base URL: `/api`  
Auth: session cookie для owner; guest reservation cookie для брони  
Формат: JSON  
Агент реализации эндпоинтов: **backend-1**  
Модели / migrations: **backend-2**

## Модели данных (логический контракт)

### User
| Поле | Тип | Примечание |
|------|-----|------------|
| id | uuid / int | PK |
| email | string | unique |
| password | hash | Django hasher |
| created_at | datetime | |

### Wishlist
| Поле | Тип | Примечание |
|------|-----|------------|
| id | uuid | |
| owner_id | FK User | |
| slug | string(8-12) | unique, `[a-z0-9]` |
| title | string | |
| birthday_date | date | для countdown |
| background_color | string | CSS hex, напр. `#1a2b3c` |
| created_at | datetime | |
| updated_at | datetime | |

### WishItem
| Поле | Тип | Примечание |
|------|-----|------------|
| id | uuid | |
| wishlist_id | FK | |
| title | string | |
| image_url | string \| null | |
| source_url | string \| null | исходная ссылка |
| notes | string \| null | |
| sort_order | int | |
| created_at | datetime | |
| updated_at | datetime | |

### Offer
| Поле | Тип | Примечание |
|------|-----|------------|
| id | uuid | |
| wish_item_id | FK | |
| marketplace | string | `wildberries` / `ozon` / `yandex_market` / `steam` / `manual` / `other` |
| url | string | |
| price | decimal \| null | |
| currency | string | ISO, default `RUB` |
| stock_status | enum | `in_stock` / `out_of_stock` / `unknown` |
| is_best | bool | один best на item |
| last_checked_at | datetime \| null | |
| created_at | datetime | |

### Reservation
| Поле | Тип | Примечание |
|------|-----|------------|
| id | uuid | |
| wish_item_id | FK | unique среди active |
| guest_token_hash | string | hash cookie token |
| created_at | datetime | |
| released_at | datetime \| null | null = активна |

Правило: у item максимум одна активная бронь (`released_at IS NULL`).

## Публичные типы ответа (фронт)

```ts
// frontend/lib/types.ts - writer: frontend-2 (синхрон с этим контрактом)

type StockStatus = "in_stock" | "out_of_stock" | "unknown";
type ItemFilter = "all" | "reserved" | "free";

type PublicOffer = {
  id: string;
  marketplace: string;
  url: string;
  price: string | null; // decimal as string
  currency: string;
  stock_status: StockStatus;
  is_best: boolean;
};

type PublicWishItem = {
  id: string;
  title: string;
  image_url: string | null;
  source_url: string | null;
  notes: string | null;
  is_reserved: boolean;
  reserved_by_me: boolean; // по cookie гостя
  best_offer: PublicOffer | null;
  offers: PublicOffer[];
};

type PublicWishlist = {
  slug: string;
  title: string;
  birthday_date: string; // YYYY-MM-DD
  days_until_birthday: number; // 0..365, учёт года
  background_color: string;
  items: PublicWishItem[];
};

type ParsePreview = {
  ok: boolean;
  title: string | null;
  price: string | null;
  currency: string | null;
  image_url: string | null;
  stock_status: StockStatus | null;
  marketplace: string | null;
  source_url: string;
  needs_manual: boolean; // true если парсинг не удался
};
```

## Эндпоинты

### Auth (owner)

| Метод | Путь | Auth | Запрос | Ответ |
|-------|------|------|--------|-------|
| POST | `/api/auth/register` | no | `{ email, password }` | `{ user: { id, email } }` + Set-Cookie session |
| POST | `/api/auth/login` | no | `{ email, password }` | `{ user: { id, email } }` + Set-Cookie session |
| POST | `/api/auth/logout` | owner | - | `{ ok: true }` |
| GET | `/api/auth/me` | owner | - | `{ user: { id, email } }` |

### Wishlist (owner)

| Метод | Путь | Auth | Запрос | Ответ |
|-------|------|------|--------|-------|
| GET | `/api/me/wishlists` | owner | - | `{ items: WishlistSummary[] }` |
| POST | `/api/me/wishlists` | owner | `{ title, birthday_date, background_color? }` | `WishlistDetail` (со slug) |
| GET | `/api/me/wishlists/{id}` | owner | - | `WishlistDetail` + items |
| PATCH | `/api/me/wishlists/{id}` | owner | `{ title?, birthday_date?, background_color? }` | `WishlistDetail` |
| DELETE | `/api/me/wishlists/{id}` | owner | - | `{ ok: true }` |

`WishlistSummary`: `{ id, slug, title, birthday_date, background_color, items_count }`  
`WishlistDetail`: summary + `items: OwnerWishItem[]` (как public + raw offers)

### Items (owner)

| Метод | Путь | Auth | Запрос | Ответ |
|-------|------|------|--------|-------|
| POST | `/api/me/wishlists/{id}/items/parse` | owner | `{ url }` | `ParsePreview` |
| POST | `/api/me/wishlists/{id}/items` | owner | см. ниже | `OwnerWishItem` |
| PATCH | `/api/me/items/{item_id}` | owner | partial fields | `OwnerWishItem` |
| DELETE | `/api/me/items/{item_id}` | owner | - | `{ ok: true }` |
| POST | `/api/me/items/{item_id}/refresh` | owner | - | `OwnerWishItem` (ручной refresh цены) |

**Создание item** body:

```json
{
  "title": "string",
  "image_url": "string|null",
  "source_url": "string|null",
  "notes": "string|null",
  "price": "string|null",
  "currency": "RUB",
  "offer_url": "string|null"
}
```

Flow: сначала `.../items/parse`, потом `.../items` с данными (из парса или ручными).

### Public

| Метод | Путь | Auth | Query / body | Ответ |
|-------|------|------|--------------|-------|
| GET | `/api/public/{slug}` | no | `?filter=all\|reserved\|free` | `PublicWishlist` |
| POST | `/api/public/{slug}/items/{item_id}/reserve` | guest cookie out | - | `{ ok: true, item: PublicWishItem }` + Set-Cookie |
| POST | `/api/public/{slug}/items/{item_id}/release` | guest cookie in | - | `{ ok: true, item: PublicWishItem }` |

Фильтр `filter`:
- `all` - все items
- `reserved` - только с активной бронью
- `free` - без активной брони

`days_until_birthday`: дней до ближайшей даты ДР (если сегодня - 0).

## Ошибки

Единый shape:

```json
{ "error": { "code": "ITEM_RESERVED", "message_key": "errors.item_reserved" } }
```

| HTTP | code | message_key (copywriter-2) |
|------|------|----------------------------|
| 400 | `VALIDATION_ERROR` | `errors.validation` |
| 400 | `PARSE_FAILED` | `errors.parse_failed` |
| 401 | `UNAUTHORIZED` | `errors.unauthorized` |
| 403 | `FORBIDDEN` | `errors.forbidden` |
| 403 | `NOT_YOUR_RESERVATION` | `errors.not_your_reservation` |
| 404 | `NOT_FOUND` | `errors.not_found` |
| 409 | `ITEM_RESERVED` | `errors.item_reserved` |
| 409 | `EMAIL_TAKEN` | `errors.email_taken` |
| 429 | `RATE_LIMITED` | `errors.rate_limited` |
| 500 | `SERVER_ERROR` | `errors.server` |

## Cookie брони

- Имя: `wl_r_{item_id}` или компактный signed jar `wl_reservations` (JSON map) - выбрать одну схему в реализации, зафиксировать в коде
- Значение: opaque token (не id брони)
- Атрибуты: `HttpOnly; Secure (prod); SameSite=Lax; Path=/; Max-Age=7776000`
- Сервер хранит только hash (sha256)

## Jobs (не HTTP)

| Команда | Расписание | Поведение |
|---------|------------|-----------|
| `refresh_prices` | daily cron | перепарс offers, update price/stock, recount is_best |

Ошибки парсинга одного item не роняют весь job - лог + skip.
