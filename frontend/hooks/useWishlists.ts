"use client";

import { useCallback, useEffect, useState } from "react";
import { getErrorText } from "@/lib/api";
import { createWishlist, fetchWishlists } from "@/lib/endpoints";
import type { CreateWishlistBody, WishlistSummary } from "@/lib/types";

type Status = "idle" | "loading" | "ready" | "error";

export function useWishlists() {
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<WishlistSummary[]>([]);

  const load = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const data = await fetchWishlists();
      setItems(data.items);
      setStatus("ready");
    } catch (err) {
      setError(getErrorText(err));
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const create = useCallback(async (body: CreateWishlistBody) => {
    const created = await createWishlist(body);
    setItems((prev) => [created, ...prev]);
    return created;
  }, []);

  return {
    status,
    error,
    items,
    reload: load,
    create,
  };
}
