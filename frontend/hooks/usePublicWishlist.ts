"use client";

import { useCallback, useEffect, useState } from "react";
import { getErrorText } from "@/lib/api";
import { fetchPublicWishlist, releaseItem, reserveItem } from "@/lib/endpoints";
import {
  filterPublicItems,
  type ItemFilter,
  type PublicWishItem,
  type PublicWishlist,
} from "@/lib/types";

type Status = "idle" | "loading" | "ready" | "error";

export function usePublicWishlist(slug: string) {
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [wishlist, setWishlist] = useState<PublicWishlist | null>(null);
  const [filter, setFilter] = useState<ItemFilter>("all");

  const load = useCallback(async () => {
    if (!slug) return;
    setStatus("loading");
    setError(null);
    try {
      const data = await fetchPublicWishlist(slug, "all");
      setWishlist(data);
      setStatus("ready");
    } catch (err) {
      setError(getErrorText(err));
      setStatus("error");
    }
  }, [slug]);

  useEffect(() => {
    void load();
  }, [load]);

  const items = wishlist
    ? filterPublicItems(wishlist.items, filter)
    : [];

  const patchItem = useCallback((item: PublicWishItem) => {
    setWishlist((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        items: prev.items.map((it) => (it.id === item.id ? item : it)),
      };
    });
  }, []);

  const reserve = useCallback(
    async (itemId: string) => {
      if (!slug) throw new Error("no slug");
      const res = await reserveItem(slug, itemId);
      patchItem(res.item);
      return res.item;
    },
    [slug, patchItem],
  );

  const release = useCallback(
    async (itemId: string) => {
      if (!slug) throw new Error("no slug");
      const res = await releaseItem(slug, itemId);
      patchItem(res.item);
      return res.item;
    },
    [slug, patchItem],
  );

  return {
    status,
    error,
    wishlist,
    filter,
    setFilter,
    items,
    totalCount: wishlist?.items.length ?? 0,
    reload: load,
    reserve,
    release,
    patchItem,
  };
}
