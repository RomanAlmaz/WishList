/** Sync with contracts/api.md - writer: frontend-2 */

export type StockStatus = "in_stock" | "out_of_stock" | "unknown";

export type ItemFilter = "all" | "reserved" | "free";

/** Derived client-side from is_reserved + reserved_by_me (ui.md) */
export type ReservationStatus = "free" | "reserved" | "mine";

export type PublicOffer = {
  id: string;
  marketplace: string;
  url: string;
  price: string | null;
  currency: string;
  stock_status: StockStatus;
  is_best: boolean;
};

export type PublicWishItem = {
  id: string;
  title: string;
  image_url: string | null;
  source_url: string | null;
  notes: string | null;
  is_reserved: boolean;
  reserved_by_me: boolean;
  best_offer: PublicOffer | null;
  offers: PublicOffer[];
};

export type PublicWishlist = {
  slug: string;
  title: string;
  birthday_date: string;
  days_until_birthday: number;
  background_color: string;
  items: PublicWishItem[];
};

export type ParsePreview = {
  ok: boolean;
  title: string | null;
  price: string | null;
  currency: string | null;
  image_url: string | null;
  stock_status: StockStatus | null;
  marketplace: string | null;
  source_url: string;
  needs_manual: boolean;
};

export type User = {
  id: string;
  email: string;
};

export type WishlistSummary = {
  id: string;
  slug: string;
  title: string;
  birthday_date: string;
  background_color: string;
  items_count: number;
};

export type OwnerWishItem = PublicWishItem & {
  sort_order?: number;
  created_at?: string;
  updated_at?: string;
};

export type WishlistDetail = WishlistSummary & {
  items: OwnerWishItem[];
  created_at?: string;
  updated_at?: string;
};

export type CreateWishlistBody = {
  title: string;
  birthday_date: string;
  background_color?: string;
};

export type UpdateWishlistBody = {
  title?: string;
  birthday_date?: string;
  background_color?: string;
};

export type CreateItemBody = {
  title: string;
  image_url?: string | null;
  source_url?: string | null;
  notes?: string | null;
  price?: string | null;
  currency?: string;
  offer_url?: string | null;
};

export type UpdateItemBody = Partial<CreateItemBody>;

export type ApiErrorCode =
  | "VALIDATION_ERROR"
  | "PARSE_FAILED"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_YOUR_RESERVATION"
  | "NOT_FOUND"
  | "ITEM_RESERVED"
  | "EMAIL_TAKEN"
  | "RATE_LIMITED"
  | "SERVER_ERROR"
  | "NETWORK_ERROR"
  | "LOGIN_FAILED";

export type ApiErrorBody = {
  error: {
    code: ApiErrorCode | string;
    message_key: string;
  };
};

export type AuthMode = "login" | "register";

export function getReservationStatus(item: {
  is_reserved: boolean;
  reserved_by_me: boolean;
}): ReservationStatus {
  if (item.reserved_by_me) return "mine";
  if (item.is_reserved) return "reserved";
  return "free";
}

export function filterPublicItems(
  items: PublicWishItem[],
  filter: ItemFilter,
): PublicWishItem[] {
  if (filter === "all") return items;
  if (filter === "free") {
    return items.filter((item) => !item.is_reserved);
  }
  return items.filter((item) => item.is_reserved);
}
