"use client";

import { useCallback, useEffect, useState } from "react";
import { getErrorText } from "@/lib/api";
import { fetchMe, login, logout, register } from "@/lib/endpoints";
import type { User } from "@/lib/types";

type Status = "idle" | "loading" | "authenticated" | "anonymous" | "error";

export function useAuth(opts?: { auto?: boolean }) {
  const auto = opts?.auto ?? true;
  const [status, setStatus] = useState<Status>(auto ? "loading" : "idle");
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setStatus("loading");
    setError(null);
    try {
      const data = await fetchMe();
      setUser(data.user);
      setStatus("authenticated");
      return data.user;
    } catch {
      setUser(null);
      setStatus("anonymous");
      return null;
    }
  }, []);

  useEffect(() => {
    if (auto) void refresh();
  }, [auto, refresh]);

  const signIn = useCallback(async (email: string, password: string) => {
    setError(null);
    try {
      const data = await login(email, password);
      setUser(data.user);
      setStatus("authenticated");
      return data.user;
    } catch (err) {
      const text = getErrorText(err);
      setError(text);
      throw err;
    }
  }, []);

  const signUp = useCallback(async (email: string, password: string) => {
    setError(null);
    try {
      const data = await register(email, password);
      setUser(data.user);
      setStatus("authenticated");
      return data.user;
    } catch (err) {
      const text = getErrorText(err);
      setError(text);
      throw err;
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await logout();
    } finally {
      setUser(null);
      setStatus("anonymous");
    }
  }, []);

  return {
    status,
    user,
    error,
    setError,
    refresh,
    signIn,
    signUp,
    signOut,
    isAuthenticated: status === "authenticated",
  };
}
