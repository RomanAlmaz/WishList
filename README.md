# WishList

Монорепо вишлиста: Django API + Next.js UI.

## Структура

```
backend/     # Django + Django Ninja, PostgreSQL
frontend/    # Next.js App Router + HeroUI v3
contracts/   # контракты команды (/team)
content/     # UI copy (labels.ts, errors.ts)
```

Контракты: см. `contracts/architecture.md`.

## Требования

- Python 3.12+ (проверено на 3.14)
- Node.js 20+
- (опционально) Docker Desktop для Postgres

## Env

1. Скопируй `.env.example` в `.env` в корне репо.
2. Задай `DJANGO_SECRET_KEY` (и при желании `SECRET_KEY` - тот же placeholder).
3. По умолчанию БД - SQLite (`backend/db.sqlite3`).
4. Для Postgres: подними `docker compose up -d db` и в `.env` укажи  
   `DATABASE_URL=postgres://wishlist:wishlist@localhost:5432/wishlist`

## Backend

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python manage.py migrate
python manage.py runserver
```

Если `migrate` ругается на InconsistentMigrationHistory - удали `backend/db.sqlite3` и снова `python manage.py migrate`.

API: `http://127.0.0.1:8000` (роуты `/api/...` добавит backend-1).

Ежедневное обновление цен (когда команда будет реализована):

```powershell
python manage.py refresh_prices
```

## Frontend

```powershell
cd frontend
npm install
npm run dev
```

UI: `http://localhost:3000`  
В браузере зови `/api/...` (`NEXT_PUBLIC_API_URL=/api`) - Next rewrite проксирует на Django `:8000` (same-origin cookies).  
Copy из репо: alias `@content/*` -> `../content/*` (не relative `../../content`).

HeroUI v3: пакеты `@heroui/react` + `@heroui/styles`, без `HeroUIProvider`.  
В `app/globals.css` должны быть импорты (по порядку):

```css
@import "tailwindcss";
@import "@heroui/styles";
```

## Docker (опционально)

Только Postgres:

```powershell
docker compose up -d db
```

## Скрипты frontend

| Команда        | Что делает              |
|----------------|-------------------------|
| `npm run dev`  | Next.js dev (Turbopack) |
| `npm run build`| production build        |
| `npm run start`| production server       |
