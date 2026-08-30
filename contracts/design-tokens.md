# Design tokens (raw)

> Writer: **designer-2**. Источник сырых значений. Краткая сводка и правила - в `contracts/ui.md` секции Design tokens / Visual.

Направление: **ink + spruce** - холодная бумага, чернильный текст, один акцент spruce (не purple). Плотность Linear / Things.

---

## CSS variables (`:root` / app shell)

```css
:root {
  /* Color - app shell (landing, auth, dashboard) */
  --wl-bg: oklch(0.985 0.004 240);           /* #f7f8fa approx - cool paper, not cream */
  --wl-bg-elevated: oklch(1 0 0);            /* #ffffff - cards / panels on shell */
  --wl-bg-muted: oklch(0.955 0.006 240);     /* #eef0f3 - skeleton, inset wells */
  --wl-fg: oklch(0.22 0.02 250);             /* #1a1d24 - primary text */
  --wl-fg-muted: oklch(0.52 0.02 250);       /* #6b7280-ish - meta, hints */
  --wl-border: oklch(0.88 0.01 240);         /* hairline borders, 1px */
  --wl-accent: oklch(0.48 0.09 195);         /* spruce teal - ONE accent */
  --wl-accent-fg: oklch(0.99 0.005 195);     /* text/icons on accent */
  --wl-accent-hover: oklch(0.42 0.09 195);
  --wl-accent-subtle: oklch(0.94 0.03 195);  /* chip / selected tab wash */
  --wl-danger: oklch(0.55 0.18 25);          /* delete / errors */
  --wl-danger-fg: oklch(0.99 0.01 25);
  --wl-ok: oklch(0.55 0.12 155);            /* in stock / success toast accent */
  --wl-ok-fg: oklch(0.99 0.01 155);
  --wl-warning: oklch(0.72 0.12 75);         /* partial parse / needs_manual (optional) */

  /* Focus ring */
  --wl-ring: oklch(0.48 0.09 195 / 0.45);

  /* Radius - moderate, not pill-everywhere */
  --wl-radius-sm: 6px;
  --wl-radius: 8px;
  --wl-radius-lg: 12px;
  --wl-radius-full: 9999px; /* ONLY FilterTabs pill indicator / avatar if any */

  /* Typography - Google Fonts */
  --wl-font-sans: "Manrope", ui-sans-serif, sans-serif;
  --wl-font-display: "Syne", ui-sans-serif, sans-serif;
  --wl-font-mono: "IBM Plex Mono", ui-monospace, monospace; /* slug URL row optional */

  /* Type scale (dense) */
  --wl-text-xs: 0.75rem;    /* 12 */
  --wl-text-sm: 0.8125rem;  /* 13 */
  --wl-text-md: 0.875rem;   /* 14 - body default */
  --wl-text-lg: 1rem;       /* 16 */
  --wl-text-xl: 1.25rem;    /* 20 - section */
  --wl-text-display: 1.75rem; /* 28 - public title mobile */
  --wl-text-display-lg: 2.25rem; /* 36 - public title desktop */
  --wl-leading-tight: 1.25;
  --wl-leading-snug: 1.4;
  --wl-leading-body: 1.5;
  --wl-tracking-display: -0.02em;

  /* Spacing - 4px base, Things/Linear density */
  --wl-space-0: 0;
  --wl-space-0-5: 2px;
  --wl-space-1: 4px;
  --wl-space-1-5: 6px;
  --wl-space-2: 8px;
  --wl-space-3: 12px;
  --wl-space-4: 16px;
  --wl-space-5: 20px;
  --wl-space-6: 24px;
  --wl-space-8: 32px;
  --wl-space-10: 40px;
  --wl-space-12: 48px;

  /* Elevation - single soft shadow max; no multi-layer glow */
  --wl-shadow-sm: 0 1px 2px oklch(0.22 0.02 250 / 0.06);
  --wl-shadow-card: 0 1px 3px oklch(0.22 0.02 250 / 0.08);

  /* Motion */
  --wl-ease-out: cubic-bezier(0.16, 1, 0.3, 1);
  --wl-duration-fast: 120ms;
  --wl-duration: 180ms;
  --wl-duration-slow: 240ms;

  /* Public page - set at runtime from wishlist.background_color + contrast rule */
  --wl-bg-user: var(--wl-bg); /* replaced by hex/oklch from API */
  --wl-on-bg-fg: var(--wl-fg);
  --wl-on-bg-muted: var(--wl-fg-muted);
  --wl-surface-public: var(--wl-bg-elevated); /* card surface on public */
  --wl-filter-sticky-bg: color-mix(in oklch, var(--wl-bg-user) 88%, var(--wl-on-bg-fg));
}
```

### Hex fallbacks (если нужен picker / email / OG)

| Token | Hex approx |
|-------|------------|
| `--wl-bg` | `#F7F8FA` |
| `--wl-fg` | `#1A1D24` |
| `--wl-fg-muted` | `#6B7285` |
| `--wl-accent` | `#1F6F73` |
| `--wl-danger` | `#C43C2C` |
| `--wl-ok` | `#2A8A5C` |
| Default `wishlist.background_color` | `#E8EEF0` (cool mist, matches shell mood) |

---

## Fonts load

Google Fonts (или Bunny mirror тех же семейств):

```
Manrope: 400, 500, 600, 700
Syne: 600, 700
IBM Plex Mono: 400 (optional)
```

Self-host имена те же. Не Inter / Roboto / Arial / system-ui as primary.

---

## Contrast on `wishlist.background_color`

### Алгоритм (runtime, frontend-2)

1. Парсить `background_color` в sRGB (hex `#RRGGBB`).
2. Relative luminance `L` по WCAG 2.x:
   - `R,G,B` linearize; `L = 0.2126 R + 0.7152 G + 0.0722 B`
3. Порог: **`L >= 0.45` -> light bg**, иначе **dark bg**.
4. Выставить переменные на корне публичной страницы:

| Mode | `--wl-on-bg-fg` | `--wl-on-bg-muted` | `--wl-surface-public` | `--wl-filter-sticky-bg` |
|------|-----------------|--------------------|------------------------|-------------------------|
| light | `oklch(0.20 0.02 250)` | `oklch(0.20 0.02 250 / 0.62)` | `oklch(1 0 0 / 0.92)` | `color-mix(in oklch, var(--wl-bg-user) 82%, black)` с opacity ~0.92 backdrop |
| dark | `oklch(0.97 0.01 240)` | `oklch(0.97 0.01 240 / 0.68)` | `oklch(0.22 0.02 250 / 0.88)` | `color-mix(in oklch, var(--wl-bg-user) 78%, white)` ~0.92 |

5. Title + Countdown используют `--wl-on-bg-fg` / `--wl-on-bg-muted` **на голому фоне**.
6. `WishItemCard` / empty states - на `--wl-surface-public` + внутренний текст `--wl-fg` / `--wl-fg-muted` (фиксированный ink на светлой карточке) **или** инверсия: если surface dark mode выше - `--wl-on-bg-fg` внутри карточки. Рекомендация MVP: **карточки всегда светлая поверхность** (`oklch(1 0 0 / 0.94)` + `--wl-fg`) на любом user bg - стабильный контраст. Title/Countdown/tabs labels - auto on-bg.
7. Акцент на публичке остаётся `--wl-accent` (spruce). Если `contrast(accent, surface) < 3:1` - затемнить accent через `oklch(from var(--wl-accent) calc(l - 0.08) c h)` только для текста/outline, заливка кнопок ok.
8. Не класть raw white text на light pastel и не raw black на near-black user bg без шага 3-4.

### Sticky FilterTabs

- `background: var(--wl-filter-sticky-bg)` + `backdrop-filter: blur(8px)` optional
- `border-bottom: 1px solid color-mix(in oklch, var(--wl-on-bg-fg) 12%, transparent)`
- Без glow, без multi-shadow

---

## HeroUI theme bridge

Маппинг WishList tokens -> HeroUI semantic (override в CSS после `@import "@heroui/styles"`):

| HeroUI var (пример) | WishList |
|---------------------|----------|
| `--accent` | `var(--wl-accent)` |
| `--accent-foreground` | `var(--wl-accent-fg)` |
| `--background` | `var(--wl-bg)` |
| `--foreground` | `var(--wl-fg)` |
| `--danger` | `var(--wl-danger)` |
| `--success` / ok | `var(--wl-ok)` |
| radius theme | `--wl-radius` |

Semantic Button variants: `primary` = accent, `secondary`/`outline` = Buy, `danger` = delete, `ghost` = tertiary/cancel.
