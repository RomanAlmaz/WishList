# Контракт копирайта WishList

## Формат copy

| Поле | Значение |
|------|----------|
| Формат | TypeScript modules (`.ts`) |
| Labels | `content/labels.ts` |
| Errors / toasts / validation | `content/errors.ts` |
| Locale | ru only (MVP), без i18n framework |
| Импорт с фронта | `import { labels } from "@/../content/labels"` или re-export через `frontend/content` - решение devops/frontend при scaffold; **источник правды** = `content/*.ts` |

Frontend **не** хардкодит UI-текст. Только ключи из файлов ниже.

Структура файлов:

```ts
// content/labels.ts
export const labels = {
  nav: { ... },
  auth: { ... },
  dashboard: { ... },
  public: { ... },
  item: { ... },
} as const;

// content/errors.ts
export const errors = {
  validation: "...",
  unauthorized: "...",
  // ...
} as const;
```

API `message_key` вида `errors.item_reserved` мапится на `errors.item_reserved` в `content/errors.ts`.

---

## Ключи (labels)

> Writer: **copywriter-1**. Финальный human-style текст в `content/labels.ts`. Плейсхолдер `{days}` - подставить число на фронте.

| Ключ | Текст | Владелец | Файл |
|------|-------|----------|------|
| `labels.nav.home` | Главная | copywriter-1 | `content/labels.ts` |
| `labels.nav.dashboard` | Кабинет | copywriter-1 | `content/labels.ts` |
| `labels.nav.login` | Войти | copywriter-1 | `content/labels.ts` |
| `labels.nav.logout` | Выйти | copywriter-1 | `content/labels.ts` |
| `labels.auth.email` | Email | copywriter-1 | `content/labels.ts` |
| `labels.auth.password` | Пароль | copywriter-1 | `content/labels.ts` |
| `labels.auth.loginSubmit` | Войти | copywriter-1 | `content/labels.ts` |
| `labels.auth.registerSubmit` | Создать аккаунт | copywriter-1 | `content/labels.ts` |
| `labels.auth.toRegister` | Нет аккаунта | copywriter-1 | `content/labels.ts` |
| `labels.auth.toLogin` | Уже есть аккаунт | copywriter-1 | `content/labels.ts` |
| `labels.dashboard.title` | Мои списки | copywriter-1 | `content/labels.ts` |
| `labels.dashboard.create` | Новый список | copywriter-1 | `content/labels.ts` |
| `labels.dashboard.empty` | Пока нет списков. Создай первый. | copywriter-1 | `content/labels.ts` |
| `labels.wishlist.title` | Название | copywriter-1 | `content/labels.ts` |
| `labels.wishlist.birthday` | Дата рождения | copywriter-1 | `content/labels.ts` |
| `labels.wishlist.bgColor` | Цвет фона | copywriter-1 | `content/labels.ts` |
| `labels.wishlist.save` | Сохранить | copywriter-1 | `content/labels.ts` |
| `labels.wishlist.publicLink` | Публичная ссылка | copywriter-1 | `content/labels.ts` |
| `labels.wishlist.copyLink` | Копировать ссылку | copywriter-1 | `content/labels.ts` |
| `labels.item.addByLink` | По ссылке | copywriter-1 | `content/labels.ts` |
| `labels.item.addManual` | Вручную | copywriter-1 | `content/labels.ts` |
| `labels.item.url` | Ссылка на товар | copywriter-1 | `content/labels.ts` |
| `labels.item.parse` | Подтянуть данные | copywriter-1 | `content/labels.ts` |
| `labels.item.title` | Название | copywriter-1 | `content/labels.ts` |
| `labels.item.price` | Цена | copywriter-1 | `content/labels.ts` |
| `labels.item.image` | Фото | copywriter-1 | `content/labels.ts` |
| `labels.item.notes` | Заметка | copywriter-1 | `content/labels.ts` |
| `labels.item.save` | Добавить | copywriter-1 | `content/labels.ts` |
| `labels.item.edit` | Изменить | copywriter-1 | `content/labels.ts` |
| `labels.item.delete` | Удалить | copywriter-1 | `content/labels.ts` |
| `labels.item.refresh` | Обновить цену | copywriter-1 | `content/labels.ts` |
| `labels.item.emptyOwner` | Пока пусто. Добавь первый товар. | copywriter-1 | `content/labels.ts` |
| `labels.public.countdown` | Осталось {days} дн. | copywriter-1 | `content/labels.ts` |
| `labels.public.countdownToday` | Сегодня день рождения | copywriter-1 | `content/labels.ts` |
| `labels.public.filterAll` | Все | copywriter-1 | `content/labels.ts` |
| `labels.public.filterReserved` | Забронированные | copywriter-1 | `content/labels.ts` |
| `labels.public.filterFree` | Свободные | copywriter-1 | `content/labels.ts` |
| `labels.public.buy` | Купить | copywriter-1 | `content/labels.ts` |
| `labels.public.reserve` | Забронировать | copywriter-1 | `content/labels.ts` |
| `labels.public.release` | Снять бронь | copywriter-1 | `content/labels.ts` |
| `labels.public.reserved` | Забронировано | copywriter-1 | `content/labels.ts` |
| `labels.public.outOfStock` | Нет в наличии | copywriter-1 | `content/labels.ts` |
| `labels.public.empty` | В списке пока ничего нет. | copywriter-1 | `content/labels.ts` |
| `labels.public.emptyFilter` | Ничего в этой категории. | copywriter-1 | `content/labels.ts` |

---

## Сообщения об ошибках

> Writer: **copywriter-2**. Финальный текст в `content/errors.ts`.

| Ключ | Текст | Владелец | Файл |
|------|-------|----------|------|
| `errors.validation` | Проверь поля и попробуй снова | copywriter-2 | `content/errors.ts` |
| `errors.parse_failed` | Не удалось прочитать ссылку. Заполни вручную | copywriter-2 | `content/errors.ts` |
| `errors.unauthorized` | Нужно войти | copywriter-2 | `content/errors.ts` |
| `errors.forbidden` | Нет доступа | copywriter-2 | `content/errors.ts` |
| `errors.not_your_reservation` | Это чужая бронь | copywriter-2 | `content/errors.ts` |
| `errors.not_found` | Не найдено | copywriter-2 | `content/errors.ts` |
| `errors.item_reserved` | Уже забронировано | copywriter-2 | `content/errors.ts` |
| `errors.email_taken` | Этот email уже занят | copywriter-2 | `content/errors.ts` |
| `errors.rate_limited` | Слишком часто. Подожди немного | copywriter-2 | `content/errors.ts` |
| `errors.server` | Что-то сломалось. Попробуй ещё раз | copywriter-2 | `content/errors.ts` |
| `errors.login_failed` | Неверный email или пароль | copywriter-2 | `content/errors.ts` |
| `errors.network` | Нет сети. Проверь соединение | copywriter-2 | `content/errors.ts` |
| `errors.toast.saved` | Сохранено | copywriter-2 | `content/errors.ts` |
| `errors.toast.deleted` | Удалено | copywriter-2 | `content/errors.ts` |
| `errors.toast.reserved` | Забронировано | copywriter-2 | `content/errors.ts` |
| `errors.toast.released` | Бронь снята | copywriter-2 | `content/errors.ts` |
| `errors.toast.linkCopied` | Ссылка скопирована | copywriter-2 | `content/errors.ts` |
| `errors.field.required` | Заполни поле | copywriter-2 | `content/errors.ts` |
| `errors.field.email` | Нужен нормальный email | copywriter-2 | `content/errors.ts` |
| `errors.field.password` | Пароль слишком короткий | copywriter-2 | `content/errors.ts` |

## Правило

Файлы `content/labels.ts` и `content/errors.ts` - единственный источник UI-текста.
Стиль: коротко, как Linear/Things; без «Добро пожаловать» и AI-воды; без `!` в каждом предложении.
