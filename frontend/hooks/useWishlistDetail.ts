"use client";

import { useCallback, useEffect, useState } from "react";
import { getErrorText } from "@/lib/api";
import {
  createItem,
  deleteItem,
  fetchWishlist,
  parseItemUrl,
  refreshItem,
  updateItem,
  updateWishlist,
} from "@/lib/endpoints";
import type {
  CreateItemBody,
  OwnerWishItem,
  ParsePreview,
  UpdateItemBody,
  UpdateWishlistBody,
  WishlistDetail,
} from "@/lib/types";

type Status = "idle" | "loading" | "ready" | "error";

export function useWishlistDetail(id: string) {
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [wishlist, setWishlist] = useState<WishlistDetail | null>(null);

  const load = useCallback(async () => {
    if (!id) return;
    setStatus("loading");
    setError(null);
    try {
      const data = await fetchWishlist(id);
      setWishlist(data);
      setStatus("ready");
    } catch (err) {
      setError(getErrorText(err));
      setStatus("error");
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  const saveSettings = useCallback(
    async (body: UpdateWishlistBody) => {
      const data = await updateWishlist(id, body);
      setWishlist(data);
      return data;
    },
    [id],
  );

  const parse = useCallback(
    async (url: string): Promise<ParsePreview> => {
      return parseItemUrl(id, url);
    },
    [id],
  );

  const addItem = useCallback(
    async (body: CreateItemBody) => {
      const item = await createItem(id, body);
      setWishlist((prev) =>
        prev
          ? {
              ...prev,
              items: [item, ...prev.items],
              items_count: prev.items_count + 1,
            }
          : prev,
      );
      return item;
    },
    [id],
  );

  const patchItem = useCallback(
    async (itemId: string, body: UpdateItemBody) => {
      const item = await updateItem(itemId, body);
      setWishlist((prev) =>
        prev
          ? {
              ...prev,
              items: prev.items.map((it) => (it.id === itemId ? item : it)),
            }
          : prev,
      );
      return item;
    },
    [],
  );

  const removeItem = useCallback(async (itemId: string) => {
    await deleteItem(itemId);
    setWishlist((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.filter((it) => it.id !== itemId),
            items_count: Math.max(0, prev.items_count - 1),
          }
        : prev,
    );
  }, []);

  const refresh = useCallback(async (itemId: string) => {
    const item = await refreshItem(itemId);
    setWishlist((prev) =>
      prev
        ? {
            ...prev,
            items: prev.items.map((it) => (it.id === itemId ? item : it)),
          }
        : prev,
    );
    return item;
  }, []);

  const setItems = useCallback((items: OwnerWishItem[]) => {
    setWishlist((prev) => (prev ? { ...prev, items } : prev));
  }, []);

  return {
    status,
    error,
    wishlist,
    reload: load,
    saveSettings,
    parse,
    addItem,
    patchItem,
    removeItem,
    refresh,
    setItems,
  };
}
