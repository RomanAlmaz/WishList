# Контракт UI WishList

Разделение writers (shared-contract):
- **designer-1** - секции `## UX / flows` и `## Layout`
- **designer-2** - секции `## Design tokens` и `## Visual / components`
- **architect-1** - каркас экранов и привязка к routes (ниже); designers дополняют детали

---

## Экраны (маршруты)

| Экран | Route | Owner page | Компоненты (frontend-2) |
|-------|-------|------------|-------------------------|
| Landing / вход | `/` | frontend-1 | `AuthForm`, `SiteHeader` |
| Регистрация | `/register` | frontend-1 | `AuthForm` |
| Логин | `/login` | frontend-1 | `AuthForm` |
| Кабинет: списки | `/dashboard` | frontend-1 | `WishlistList`, `CreateWishlistDialog` |
| Кабинет: редактирование | `/dashboard/[id]` | frontend-1 | `WishlistSettings`, `ItemEditor`, `AddItemPanel`, `OwnerItemCard` |
| Публичный вишлист | `/[slug]` | frontend-1 | `PublicHero`, `Countdown`, `FilterTabs`, `WishItemCard`, `ReserveButton` |

Auth guard: `/dashboard/**` - только session owner, иначе redirect `/login`.

---

## UX / flows

> Writer: **designer-1**. Плотность Linear / Things. Без SaaS-hero. Copy - только ключи `labels.*` / `errors.*`, финальный текст у copywriters.

### Принципы взаимодействия
- Один экран = одна задача. Нет виджетов-статистики, promo-блоков, onboarding tours.
- Действия глагольные и рядом с объектом (на карточке / в панели), не в далеком toolbar.
- Feedback локальный: toast / inline на панели / состояние кнопки. Полный page spinner - только первая загрузка экрана.
- Guest cookie невидима в UI: гость видит свою бронь через `reservation_status` с API (`free` | `reserved` | `mine`), не через «войти».
- Контраст текста на `background_color` - правило designer-2; flow не меняется.

### Breakpoints (общие)
| Имя | Ширина | Поведение |
|-----|--------|-----------|
| mobile | < 640px | 1 колонка, sticky filter где указано |
| tablet | 640-1023px | 1-2 колонки карточек |
| desktop | >= 1024px | узкий content column в кабинете; публичка до 3 колонок |

---

### Flow: auth (landing / login / register)
1. `/` - короткий вход: CTA на `labels.nav.login` / регистрацию. Не marketing hero.
2. `/login`, `/register` - одна форма `AuthForm`, переключение через `labels.auth.toRegister` / `labels.auth.toLogin`.
3. Успех -> `/dashboard`. Ошибка формы -> inline `errors.login_failed` / `errors.validation` / `errors.email_taken`, без смены route.
4. Неавторизованный заход на `/dashboard/**` -> redirect `/login` (`?next=` optional v1).

**Состояния:** loading submit (кнопка disabled + spinner in button); network -> `errors.network`.

---

### Flow: создать вишлист
1. `/dashboard` - `labels.dashboard.create` открывает `CreateWishlistDialog`.
2. Поля: `labels.wishlist.title` (required), `labels.wishlist.birthday` (required), `labels.wishlist.bgColor` (optional, default из tokens).
3. Submit -> POST -> redirect `/dashboard/[id]`.
4. Cancel / Esc закрывает dialog без сохранения.

**Empty `/dashboard`:** `labels.dashboard.empty` + primary `labels.dashboard.create` (фокус на CTA).
**Loading:** skeleton 3-5 строк списка, не spinner по центру.
**Error create:** toast / dialog inline `errors.server` / `errors.validation`; dialog остаётся открытым.

---

### Flow: кабинет списков `/dashboard`
1. Вертикальный плотный список: title, дата ДР, короткий meta (кол-во items optional).
2. Tap/click строки -> `/dashboard/[id]`.
3. Sidebar на mobile нет; desktop - optional узкий список слева (v1 ok без sidebar).

---

### Flow: редактирование списка `/dashboard/[id]`
Порядок блоков сверху вниз (один scroll, без вкладок MVP):

1. **Шапка списка** - title в `WishlistSettings`.
2. **Публичная ссылка** - read-only URL `/{slug}` + `labels.wishlist.copyLink`. Copy -> toast `errors.toast.linkCopied`. Отдельной share-страницы нет.
3. **WishlistSettings** - `labels.wishlist.birthday`, `labels.wishlist.bgColor` (swatches + custom). Save -> `labels.wishlist.save` -> toast `errors.toast.saved`.
4. **AddItemPanel** - всегда над списком товаров (не modal-only).
5. **Список OwnerItemCard** - newest first.

**Sticky (mobile):** при focus в `AddItemPanel` - scroll into view; `labels.item.save` в конце панели (не global sticky app bar).

---

### Flow: добавить товар по ссылке
1. Segment `labels.item.addByLink` в `AddItemPanel`.
2. URL (`labels.item.url`) -> `labels.item.parse`.
3. Parse loading: skeleton preview внутри панели (image + 2 lines), parse disabled. Не page spinner.
4. Успех: preview title / image / price / stock - поля editable до save.
5. `labels.item.save` -> item в списке; панель сбрасывается к пустому URL; tab «по ссылке» остаётся.
6. Parse fail / partial: inline или toast `errors.parse_failed`; поля частичные (`needs_manual`); URL сохранён; save ok если заполнен `labels.item.title`.
7. Save fail: `errors.server` / `errors.validation`; preview не сбрасывать.

---

### Flow: добавить вручную
1. Segment `labels.item.addManual`.
2. Required: `labels.item.title`. Optional: price, image URL, source URL, `labels.item.notes`.
3. Save -> тот же список. Пустой title -> `errors.field.required` у поля.

---

### Flow: owner управляет карточкой
1. `labels.item.edit` - inline или compact dialog тех же полей.
2. `labels.item.delete` - короткий confirm; успех -> toast `errors.toast.deleted`.
3. `labels.item.refresh` - spinner на кнопке карточки; обновляет price/stock; fail -> `errors.server`, данные без изменения.
4. Owner видит badge `labels.public.reserved`, без имени гостя и без release чужой брони.

---

### Flow: настройка цвета фона
1. В `WishlistSettings` - swatches + picker (`labels.wishlist.bgColor`).
2. Локальный preview в settings; persist только по explicit Save (MVP).
3. После PATCH публичная `/[slug]` берёт новый фон на следующем fetch.

---

### Flow: гость открывает публичный вишлист `/{slug}`
1. Load by slug. 404 -> `errors.not_found` (спокойно, без marketing empty).
2. Фон страницы = `background_color`.
3. Шапка: title + `Countdown` (`labels.public.countdown` / `labels.public.countdownToday`).
4. `FilterTabs`: `all` | `reserved` | `free` (`labels.public.filterAll` / `filterReserved` / `filterFree`). Default = `all`.
5. Смена фильтра - client-side по уже загруженным items + лёгкий crossfade (motion - designer-2).
6. Список `WishItemCard` по фильтру.

**Cookie identity:** backend читает guest cookie; UI ветвится только по `reservation_status`.

---

### Flow: гость бронирует / снимает
1. Карточка `free`: `labels.public.buy` + `labels.public.reserve`.
2. Reserve успех -> статус `mine`, кнопка -> `labels.public.release`, toast `errors.toast.reserved`. Cookie ставит backend (Set-Cookie).
3. Карточка `mine`: Buy + Release. Release -> `free`, toast `errors.toast.released`.
4. Карточка `reserved` (чужая): Buy доступен; Reserve скрыт/disabled; badge `labels.public.reserved`. Попытка reserve -> `errors.item_reserved` или `errors.not_your_reservation`.
5. Buy всегда: `best_offer.url` в новой вкладке. Нет URL - Buy hidden/disabled.
6. Race: откат UI + `errors.item_reserved`, карточка -> `reserved`.
7. Rate limit -> `errors.rate_limited`.

**Не делать:** login wall для брони; modal «кто ты»; показ token в UI.

---

### Flow: фильтры на публичке
| Фильтр | Показать |
|--------|----------|
| all | все items |
| reserved | `reserved` + `mine` |
| free | только `free` |

- Total items = 0 -> `labels.public.empty` (tabs видны).
- Total > 0, фильтр срезал всё -> `labels.public.emptyFilter`, tabs активны чтобы вернуться на all.

---

### Empty / loading / error (сводка)

| Экран / зона | Empty | Loading | Error |
|--------------|-------|---------|-------|
| `/dashboard` lists | `labels.dashboard.empty` + CTA create | skeleton list rows | toast/banner `errors.server` / `errors.network` + retry |
| `/dashboard/[id]` items | `labels.item.emptyOwner` + фокус/scroll к AddItemPanel | skeleton cards 2-3 | toast; keep previous data на soft refresh |
| AddItemPanel parse | - | skeleton preview in panel | `errors.parse_failed`; путь manual доступен |
| AddItemPanel save | - | button spinner | `errors.field.*` / `errors.validation` |
| `/{slug}` page | `labels.public.empty` | soft skeleton: hero lines + 4 card placeholders | 404 `errors.not_found`; 5xx `errors.server` + retry |
| `/{slug}` filter | `labels.public.emptyFilter` | нет loader (client filter) | - |
| Reserve / Release | - | button pending | `errors.item_reserved`, `errors.not_your_reservation`, `errors.rate_limited`, `errors.network` |
| Copy link | - | - | clipboard fail -> `errors.server` |
| Auth | - | button pending | `errors.login_failed` / `errors.email_taken` / `errors.validation` |

Правила:
- Fail refresh одной карточки не блокирует весь кабинет.
- Без raw stack traces.
- После ошибки брони карточка = ответ сервера (source of truth).

---

## Layout

> Writer: **designer-1**. Mobile-first. Dense. Visual tokens / компоненты - зона designer-2.

### Общая сетка
- Content max-width кабинет: ~720-800px, center. Публичка: max ~960-1080px.
- Page padding mobile: 16px horizontal, 12-16px vertical. Desktop: 24px.
- Gap между карточками: 8-12px. Section gap: 20-24px.
- Заголовки секций flush left, не centered.
- Site header: compact высота, logo/name + nav. Не full-bleed marketing.

---

### Landing `/`, auth `/login` `/register`
- Одна колонка, форма max ~400px, лёгкий vertical center (не огромный hero).
- Порядок mobile: brand/name -> form -> secondary link (`toRegister` / `toLogin`).
- Без иллюстраций-коллажей и трёх feature-cards.

---

### Кабинет `/dashboard`
```
[ SiteHeader ]
[ labels.dashboard.title     ] [ labels.dashboard.create ]
[ list row ]
[ list row ]
...
```
- Row: title (primary) + birthday meta (muted) + chevron. Tap height ~44-52px.
- Empty: тот же header; empty block ниже; CTA не только в header.
- Desktop: тот же стек; sidebar - optional later.

---

### Кабинет `/dashboard/[id]`
```
[ SiteHeader ]
[ back to dashboard ]
[ WishlistSettings: title | birthday | bgColor | Save ]
[ Public link row: url + copy ]
[ AddItemPanel: tabs link|manual + fields + save ]
[ OwnerItemCard list ]
```

**Порядок mobile (строго):**
1. Back
2. Settings (MVP: всё раскрыто, плотно; без вкладок)
3. Public link row (одна линия, url truncate + copy)
4. AddItemPanel
5. Items

**Desktop:** та же вертикаль в узкой колонке. Не split settings|items в MVP.

**AddItemPanel:**
- Tabs full width на mobile.
- URL row: input + `labels.item.parse`.
- Preview: image 64-80px left + fields right; mobile - image top, fields below.
- Save full-width внизу панели на mobile.

**OwnerItemCard:**
```
[ thumb 56-72px ] [ title                    ] [ menu: edit/delete/refresh ]
                  [ price · stock · reserved ]
```
- Compact horizontal card, не огромный square tile.
- Owner actions в overflow (3 dots).
- Reserved badge inline muted.

---

### Публичная `/{slug}`
```
[ optional minimal top bar / none ]
[ Title                         ]
[ Countdown                     ]
[ FilterTabs ]
[ WishItemCard grid/list        ]
```

**Один composition:** фон на весь viewport (`background_color`). Нет inset hero image. Нет promo chips на фоне.

**Порядок блоков mobile:**
1. Title (display, left-aligned)
2. Countdown сразу под title (compact, одна строка)
3. FilterTabs - sticky top при длинном списке (`z-index` над cards; фон = page bg или semi-opaque per designer-2)
4. Cards

**Сетка карточек:**
| Breakpoint | Колонки |
|------------|---------|
| < 640px | 1 |
| 640-1023px | 2 |
| >= 1024px | 2-3 (max 3) |

**WishItemCard (public):**
```
[ image aspect ~1:1 or 4:3, full card width ]
[ title ]
[ price + stock ]
[ reserved badge if needed ]
[ actions: Buy | Reserve/Release ]
```

**Actions row mobile:**
- Две кнопки в ряд, равная ширина (Buy outline/secondary, Reserve/Release accent - visual у designer-2).
- Чужая бронь: только Buy full width.
- Page-level sticky bottom bar не нужна; actions в карточке. Notes truncate если мешают.

**Countdown:** не гигантский timer с секундами. «N дней» / `countdownToday`. Рядом с title, не отдельная marketing section.

**FilterTabs:** compact HeroUI Tabs; на узком экране scroll-x, не wrap в 2 строки.

---

### Карточка товара - роли

| Роль | Действия | Статус-инфо |
|------|----------|-------------|
| Guest, free | Buy, Reserve | price, stock |
| Guest, mine | Buy, Release | price, stock, `labels.public.reserved` |
| Guest, reserved other | Buy only | price, stock, `labels.public.reserved` |
| Owner | edit / delete / refresh (menu) | price, stock, reserved; нет Reserve/Release |

Out of stock: `labels.public.outOfStock` muted; Buy открывает URL если есть; бронь не блокируется stock в MVP.

---

### Sticky / scroll
| Элемент | Mobile | Desktop |
|---------|--------|---------|
| FilterTabs на `/{slug}` | sticky top при длинном списке | sticky optional |
| SiteHeader кабинет | static compact | static |
| AddItemPanel | static в потоке | static |
| Card actions | in-card | in-card |
| Toast | top или bottom safe-area | top-right |

Safe-area: padding-bottom на iOS для sticky filter и toasts.

---

### Антипаттерны layout
- Centered SaaS hero с градиентом и 3 feature cards
- Dashboard widgets (статистика броней, графики) в MVP
- Floating promo badges на фоне публички
- Одновременно double nav + sidebar + tabs + breadcrumbs
- Огромные empty illustrations

---

## Design tokens

> Writer: **designer-2**. Сырые значения и алгоритм контраста: [`contracts/design-tokens.md`](./design-tokens.md).

Направление: **ink + spruce** - холодная бумага, чернильный текст, один акцент spruce teal. Плотность Linear / Things.

### Ключевые CSS variables

| Token | Value | Usage |
|-------|-------|-------|
| `--wl-accent` | `oklch(0.48 0.09 195)` (~`#1F6F73`) | единственный акцент: CTA Reserve, focus, selected tab |
| `--wl-accent-fg` | `oklch(0.99 0.005 195)` | текст/иконка на accent fill |
| `--wl-bg` | `oklch(0.985 0.004 240)` (~`#F7F8FA`) | landing / auth / dashboard shell |
| `--wl-bg-elevated` | `oklch(1 0 0)` | панели, OwnerItemCard, dialogs |
| `--wl-bg-muted` | `oklch(0.955 0.006 240)` | skeleton, inset wells |
| `--wl-fg` | `oklch(0.22 0.02 250)` (~`#1A1D24`) | основной текст shell + внутри карточек |
| `--wl-fg-muted` | `oklch(0.52 0.02 250)` | meta, hints, stock muted |
| `--wl-border` | `oklch(0.88 0.01 240)` | 1px borders |
| `--wl-danger` | `oklch(0.55 0.18 25)` (~`#C43C2C`) | delete / form errors |
| `--wl-ok` | `oklch(0.55 0.12 155)` (~`#2A8A5C`) | in stock / success cue |
| `--wl-radius` | `8px` | default controls/cards (`sm` 6, `lg` 12) |
| `--wl-font-sans` | `"Manrope", ui-sans-serif, sans-serif` | UI body (Google/Bunny: 400-700) |
| `--wl-font-display` | `"Syne", ui-sans-serif, sans-serif` | public title (600-700) |
| `--wl-space-*` | 2 / 4 / 6 / 8 / 12 / 16 / 20 / 24 / 32 / 40 / 48 | dense 4px scale |
| `--wl-shadow-card` | `0 1px 3px oklch(0.22 0.02 250 / 0.08)` | max один лёгкий shadow; без glow / multi-layer |

Default `wishlist.background_color` при создании: `#E8EEF0`.

Полный набор (type scale, motion easing, HeroUI bridge) - в `design-tokens.md`.

### Контраст на `wishlist.background_color`

Публичный фон = user color на весь viewport (не `--wl-bg`).

1. WCAG relative luminance `L` от hex.
2. `L >= 0.45` -> light mode on-bg; иначе dark.
3. Title + Countdown + tab labels: `--wl-on-bg-fg` / `--wl-on-bg-muted`.
4. Sticky FilterTabs: `--wl-filter-sticky-bg` = color-mix user bg + black/white (~88%), optional `blur(8px)`.
5. Карточки MVP: всегда светлая `--wl-surface-public` (`oklch(1 0 0 / 0.94)`) + `--wl-fg` внутри - стабильный контраст на любом фоне.
6. Accent остаётся spruce; при слабом контрасте с surface - чуть затемнить только text/outline.

Детали таблицы light/dark - в `design-tokens.md`.

Антипаттерны (запрет):
- фиолетовый градиент на белом
- cream + serif + terracotta
- newspaper / hairline columns
- glow / multi-shadow / emoji-декор
- Inter / Roboto / Arial / system default как primary font
- pill radius на всех кнопках

---

## Visual / components

> Writer: **designer-2**. Layout/flow уже заданы designer-1 - здесь только look, states, HeroUI mapping. Props - секция ниже (architect); не дублировать API.

### HeroUI v3 mapping

Compound API, **без** `HeroUIProvider`. Semantic variants, не raw color props.

| UI need | HeroUI primitive | Semantic variant / notes |
|---------|------------------|--------------------------|
| Primary CTA (Reserve, Save, Create, Login submit) | `Button` | `variant="primary"` -> `--wl-accent` |
| Buy / secondary | `Button` | `variant="secondary"` или `outline` |
| Release | `Button` | `secondary` / `outline` (не danger) |
| Delete confirm | `Button` | `variant="danger"` |
| Cancel / dismiss | `Button` | `variant="tertiary"` или `ghost` |
| Filter + AddItem mode | `Tabs` / `Tabs.List` / `Tabs.Tab` / `Tabs.Panel` | selected wash `--wl-accent-subtle`, indicator accent; не wrap в 2 строки |
| Email / password / URL / fields | `TextField` + `Input` (или `Input` compound) | label сверху, dense; error = danger border + `errors.*` |
| Create wishlist / delete confirm / edit item | `Dialog` / `Modal` compound | radius `--wl-radius-lg`; без blur-glow overlay (dim only) |
| Pending | `Spinner` | inside Button; size sm |
| Toast | app toast (HeroUI Toast if present, else custom) | top / top-right; 1 shadow max |
| Owner overflow menu | `Dropdown` / `Menu` | edit / refresh / delete |
| Color swatches | custom + native `input[type=color]` | не HeroUI ColorPicker required MVP |
| Cards | custom surface **или** `Card` compound | public cards = interaction containers OK |

Theme bridge: override HeroUI `--accent`, `--background`, `--foreground`, `--danger` на `--wl-*` (см. `design-tokens.md`).

---

### `WishItemCard` (public)

**Surface:** `--wl-surface-public`, radius `--wl-radius-lg`, border `1px --wl-border` optional, shadow `--wl-shadow-card` max.

**Anatomy:** image full width aspect ~1:1 or 4:3 (object-cover, bg `--wl-bg-muted` placeholder) -> padding `--wl-space-3` -> title (`--wl-text-md` / `lg`, weight 600, 2-line clamp) -> price + stock row (`--wl-text-sm`, muted) -> reserved badge if needed -> actions row.

**Variants / states:**

| Variant (`reservation_status`) | Visual | Actions |
|--------------------------------|--------|---------|
| `free` | no badge | Buy outline + Reserve primary, equal width |
| `mine` | badge muted/accent-subtle + `labels.public.reserved` | Buy + Release (outline) |
| `reserved` | badge muted | Buy full width only; Reserve hidden |
| out of stock | stock text `--wl-fg-muted` / `labels.public.outOfStock` | Buy if URL; reserve rules unchanged MVP |
| loading actions | buttons disabled; Spinner in pressed button | |
| image fail | muted block, no emoji | |

Hover (desktop): border slightly stronger / shadow unchanged (не lift+glow). Focus-visible: `--wl-ring`.

---

### `FilterTabs`

- HeroUI `Tabs`, compact height ~36-40px, full content width.
- Labels: `labels.public.filterAll` / `filterReserved` / `filterFree`.
- Selected: text `--wl-accent` или fg + underline/indicator spruce; unselected `--wl-on-bg-muted` на публичке.
- Mobile: `overflow-x: auto`, nowrap, no 2-line wrap.
- Sticky: `z-index` над cards; bg `--wl-filter-sticky-bg`.
- States: default / selected / focus-visible / disabled (n/a MVP).

---

### `Countdown`

- Одна строка под title: `--wl-text-sm` или `md`, weight 500, color `--wl-on-bg-muted`.
- Content: `labels.public.countdown` с `N` **или** `labels.public.countdownToday` если days <= 0.
- Не гигантский timer, не секунды, не circular progress.
- Optional subtle tabular nums; без анимации каждую секунду.

---

### `AddItemPanel`

- Surface `--wl-bg-elevated`, border `--wl-border`, radius `--wl-radius-lg`, padding `--wl-space-3`/`4`.
- Top: HeroUI Tabs `link` | `manual` full width mobile.
- Link mode: `TextField` URL + `Button secondary` Parse; loading = skeleton preview (64-80px image + 2 lines) in panel.
- Manual: stacked fields dense gap `--wl-space-2`/`3`.
- Save: `Button primary` full-width mobile.
- States: idle / parsing / preview-ready / saving / field-error / parse-failed (inline, panel stays open).

---

### `AuthForm`

- Max ~400px; fields gap `--wl-space-3`; labels Manrope sm muted.
- Inputs height ~40-44px, radius `--wl-radius`.
- Submit: `Button primary` full width; pending = disabled + Spinner.
- Secondary link under form: `toRegister` / `toLogin` - text link accent, не вторая primary button.
- Inline errors under field / form: `--wl-danger`, no toast for validation MVP.

---

### `ReserveButton`

Обертка над HeroUI `Button` (или fragment Buy+Reserve).

| State | Variant | Label key |
|-------|---------|-----------|
| free | `primary` | `labels.public.reserve` |
| pending | `primary` disabled + Spinner | same |
| mine -> release | `secondary`/`outline` | `labels.public.release` |
| reserved other | not rendered | - |
| success flash | 120-180ms scale/opacity micro (см. Motion) | then settle |

Buy рядом: всегда `secondary`/`outline`, `labels.public.buy`.

---

### `OwnerItemCard` (visual note)

Horizontal compact: thumb 56-72px radius `--wl-radius-sm`; title + meta muted; overflow Menu. Reserved badge inline muted. Same elevated surface as shell cards. (Layout - designer-1.)

---

### Motion (ровно 3, не шум)

1. **Card enter (public + owner list):** opacity 0->1 + translateY 6px->0, `--wl-duration` 180ms, `--wl-ease-out`; stagger +40ms per card, max 5 then rest instant. Respect `prefers-reduced-motion: reduce` -> no move, opacity only or none.
2. **Filter change:** list crossfade 150-200ms (opacity); не slide всей сетки; keys по filter value.
3. **Reserve confirm:** on success press - button scale 0.97->1 + brief check/color settle 120ms (CSS only; HeroUI без framer). Fail - shake optional 2px x2 или только toast.

Без parallax, без ambient gradient motion, без emoji burst.

---

## Props (черновик для frontend-2)

| Компонент | Ключевые props |
|-----------|----------------|
| `WishItemCard` | `item: PublicWishItem`, `onReserve`, `onRelease` |
| `FilterTabs` | `value: ItemFilter`, `onChange` |
| `Countdown` | `days: number`, `birthdayDate: string` |
| `AddItemPanel` | `wishlistId`, `onCreated` |
| `WishlistSettings` | `wishlist`, `onSave` |
