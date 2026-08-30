import { labels } from "./copy";
import type { StockStatus } from "./types";

export function formatCountdown(days: number): string {
  if (days <= 0) return labels.public.countdownToday;
  return labels.public.countdown.replace("{days}", String(days));
}

export function formatPrice(
  price: string | null | undefined,
  currency: string | null | undefined = "RUB",
): string | null {
  if (price == null || price === "") return null;
  const cur = currency ?? "RUB";
  if (cur === "RUB") return `${price} ₽`;
  return `${price} ${cur}`;
}

export function stockLabel(status: StockStatus | null | undefined): string | null {
  if (status === "out_of_stock") return labels.public.outOfStock;
  return null;
}

export const DEFAULT_WISHLIST_BG = "#E8EEF0";

export const BG_SWATCHES = [
  "#E8EEF0",
  "#F0EDE8",
  "#E8F0EC",
  "#EDE8F0",
  "#F5E8E8",
  "#E8ECF5",
  "#1A1D24",
  "#1F6F73",
] as const;
