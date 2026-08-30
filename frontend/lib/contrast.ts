/** WCAG relative luminance + public page CSS vars (design-tokens.md) */

export type ContrastMode = "light" | "dark";

function channelToLinear(c: number): number {
  const s = c / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function parseHexColor(hex: string): { r: number; g: number; b: number } | null {
  const raw = hex.trim().replace(/^#/, "");
  if (!/^[0-9a-fA-F]{6}$/.test(raw) && !/^[0-9a-fA-F]{3}$/.test(raw)) {
    return null;
  }
  const full =
    raw.length === 3
      ? raw
          .split("")
          .map((ch) => ch + ch)
          .join("")
      : raw;
  return {
    r: parseInt(full.slice(0, 2), 16),
    g: parseInt(full.slice(2, 4), 16),
    b: parseInt(full.slice(4, 6), 16),
  };
}

export function relativeLuminance(hex: string): number | null {
  const rgb = parseHexColor(hex);
  if (!rgb) return null;
  const R = channelToLinear(rgb.r);
  const G = channelToLinear(rgb.g);
  const B = channelToLinear(rgb.b);
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

export function contrastModeForBg(hex: string): ContrastMode {
  const L = relativeLuminance(hex);
  if (L === null) return "light";
  return L >= 0.45 ? "light" : "dark";
}

export type PublicBgCssVars = {
  "--wl-bg-user": string;
  "--wl-on-bg-fg": string;
  "--wl-on-bg-muted": string;
  "--wl-surface-public": string;
  "--wl-filter-sticky-bg": string;
};

export function publicBgCssVars(backgroundColor: string): PublicBgCssVars {
  const mode = contrastModeForBg(backgroundColor);
  const bg = backgroundColor.startsWith("#")
    ? backgroundColor
    : `#${backgroundColor}`;

  if (mode === "light") {
    return {
      "--wl-bg-user": bg,
      "--wl-on-bg-fg": "oklch(0.20 0.02 250)",
      "--wl-on-bg-muted": "oklch(0.20 0.02 250 / 0.62)",
      "--wl-surface-public": "oklch(1 0 0 / 0.94)",
      "--wl-filter-sticky-bg":
        "color-mix(in oklch, var(--wl-bg-user) 82%, black)",
    };
  }

  return {
    "--wl-bg-user": bg,
    "--wl-on-bg-fg": "oklch(0.97 0.01 240)",
    "--wl-on-bg-muted": "oklch(0.97 0.01 240 / 0.68)",
    "--wl-surface-public": "oklch(1 0 0 / 0.94)",
    "--wl-filter-sticky-bg":
      "color-mix(in oklch, var(--wl-bg-user) 78%, white)",
  };
}

export function applyPublicBgVars(
  el: HTMLElement | null,
  backgroundColor: string,
): void {
  if (!el) return;
  const vars = publicBgCssVars(backgroundColor);
  for (const [key, value] of Object.entries(vars)) {
    el.style.setProperty(key, value);
  }
  el.style.backgroundColor = vars["--wl-bg-user"];
}
