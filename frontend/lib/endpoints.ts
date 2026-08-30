import { api } from "./api";
import type {
  CreateItemBody,
  CreateWishlistBody,
  ItemFilter,
  OwnerWishItem,
  ParsePreview,
  PublicWishItem,
  PublicWishlist,
  UpdateItemBody,
  UpdateWishlistBody,
  User,
  WishlistDetail,
  WishlistSummary,
} from "./types";

export async function register(email: string, password: string) {
  return api.post<{ user: User }>("/auth/register", { email, password });
}

export async function login(email: string, password: string) {
  return api.post<{ user: User }>("/auth/login", { email, password });
}

export async function logout() {
  return api.post<{ ok: true }>("/auth/logout");
}

export async function fetchMe() {
  return api.get<{ user: User }>("/auth/me");
}

export async function fetchWishlists() {
  return api.get<{ items: WishlistSummary[] }>("/me/wishlists");
}

export async function createWishlist(body: CreateWishlistBody) {
  return api.post<WishlistDetail>("/me/wishlists", body);
}

export async function fetchWishlist(id: string) {
  return api.get<WishlistDetail>(`/me/wishlists/${id}`);
}

export async function updateWishlist(id: string, body: UpdateWishlistBody) {
  return api.patch<WishlistDetail>(`/me/wishlists/${id}`, body);
}

export async function deleteWishlist(id: string) {
  return api.delete<{ ok: true }>(`/me/wishlists/${id}`);
}

export async function parseItemUrl(wishlistId: string, url: string) {
  return api.post<ParsePreview>(`/me/wishlists/${wishlistId}/items/parse`, {
    url,
  });
}

export async function createItem(wishlistId: string, body: CreateItemBody) {
  return api.post<OwnerWishItem>(`/me/wishlists/${wishlistId}/items`, body);
}

export async function updateItem(itemId: string, body: UpdateItemBody) {
  return api.patch<OwnerWishItem>(`/me/items/${itemId}`, body);
}

export async function deleteItem(itemId: string) {
  return api.delete<{ ok: true }>(`/me/items/${itemId}`);
}

export async function refreshItem(itemId: string) {
  return api.post<OwnerWishItem>(`/me/items/${itemId}/refresh`);
}

export async function fetchPublicWishlist(
  slug: string,
  filter: ItemFilter = "all",
) {
  const q = filter === "all" ? "" : `?filter=${filter}`;
  return api.get<PublicWishlist>(`/public/${slug}${q}`);
}

export async function reserveItem(slug: string, itemId: string) {
  return api.post<{ ok: true; item: PublicWishItem }>(
    `/public/${slug}/items/${itemId}/reserve`,
  );
}

export async function releaseItem(slug: string, itemId: string) {
  return api.post<{ ok: true; item: PublicWishItem }>(
    `/public/${slug}/items/${itemId}/release`,
  );
}
