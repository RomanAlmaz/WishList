import { errors } from "./copy";
import type { ApiErrorBody, ApiErrorCode } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "/api";

export class ApiError extends Error {
  readonly code: ApiErrorCode | string;
  readonly messageKey: string;
  readonly status: number;

  constructor(opts: {
    code: ApiErrorCode | string;
    messageKey: string;
    status: number;
    message?: string;
  }) {
    super(opts.message ?? opts.messageKey);
    this.name = "ApiError";
    this.code = opts.code;
    this.messageKey = opts.messageKey;
    this.status = opts.status;
  }
}

const MESSAGE_KEY_TO_TEXT: Record<string, string> = {
  "errors.validation": errors.validation,
  "errors.parse_failed": errors.parse_failed,
  "errors.unauthorized": errors.unauthorized,
  "errors.forbidden": errors.forbidden,
  "errors.not_your_reservation": errors.not_your_reservation,
  "errors.not_found": errors.not_found,
  "errors.item_reserved": errors.item_reserved,
  "errors.email_taken": errors.email_taken,
  "errors.rate_limited": errors.rate_limited,
  "errors.server": errors.server,
  "errors.login_failed": errors.login_failed,
  "errors.network": errors.network,
};

export function resolveErrorMessage(messageKey: string): string {
  return MESSAGE_KEY_TO_TEXT[messageKey] ?? errors.server;
}

export function getErrorText(err: unknown): string {
  if (err instanceof ApiError) {
    const byKey = resolveErrorMessage(err.messageKey);
    if (err.messageKey in MESSAGE_KEY_TO_TEXT || byKey !== errors.server) {
      return byKey;
    }
    // Fallback by code when message_key unknown
    switch (err.code) {
      case "ITEM_RESERVED":
        return errors.item_reserved;
      case "NOT_YOUR_RESERVATION":
        return errors.not_your_reservation;
      case "RATE_LIMITED":
        return errors.rate_limited;
      case "NETWORK_ERROR":
        return errors.network;
      default:
        return byKey;
    }
  }
  if (err instanceof TypeError) {
    return errors.network;
  }
  return errors.server;
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  if (!match) return null;
  return decodeURIComponent(match.slice(name.length + 1));
}

export function getCsrfToken(): string | null {
  return (
    readCookie("csrftoken") ??
    readCookie("csrf_token") ??
    readCookie("XSRF-TOKEN")
  );
}

const CSRF_BOOTSTRAP_PATHS = ["/auth/csrf", "/csrf"] as const;
let csrfBootstrap: Promise<string | null> | null = null;

/**
 * Ensure csrftoken cookie is present before mutating requests.
 * Tries GET /api/auth/csrf then /api/csrf if backend exposes them;
 * otherwise returns whatever cookie is already set (Django often sets on first visit).
 */
export async function ensureCsrf(): Promise<string | null> {
  const existing = getCsrfToken();
  if (existing) return existing;

  if (!csrfBootstrap) {
    csrfBootstrap = (async () => {
      for (const path of CSRF_BOOTSTRAP_PATHS) {
        try {
          await fetch(`${API_BASE}${path}`, {
            method: "GET",
            credentials: "include",
          });
        } catch {
          // endpoint may not exist yet - try next
        }
        const token = getCsrfToken();
        if (token) return token;
      }
      return getCsrfToken();
    })().finally(() => {
      csrfBootstrap = null;
    });
  }

  return csrfBootstrap;
}

type RequestOptions = Omit<RequestInit, "body"> & {
  body?: unknown;
  /** Skip JSON parse for empty responses */
  empty?: boolean;
};

async function parseError(res: Response): Promise<ApiError> {
  let body: ApiErrorBody | null = null;
  try {
    body = (await res.json()) as ApiErrorBody;
  } catch {
    body = null;
  }

  const code = body?.error?.code ?? "SERVER_ERROR";
  const messageKey = body?.error?.message_key ?? "errors.server";

  if (res.status === 401 && code === "UNAUTHORIZED") {
    return new ApiError({
      code,
      messageKey,
      status: res.status,
    });
  }

  return new ApiError({
    code,
    messageKey,
    status: res.status,
  });
}

export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { body, empty, headers: initHeaders, ...rest } = options;
  const method = (rest.method ?? (body !== undefined ? "POST" : "GET")).toUpperCase();
  const headers = new Headers(initHeaders);

  if (body !== undefined && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  if (method !== "GET" && method !== "HEAD") {
    const csrf = await ensureCsrf();
    if (csrf && !headers.has("X-CSRFToken")) {
      headers.set("X-CSRFToken", csrf);
    }
  }

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...rest,
      method,
      headers,
      credentials: "include",
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError({
      code: "NETWORK_ERROR",
      messageKey: "errors.network",
      status: 0,
    });
  }

  if (!res.ok) {
    throw await parseError(res);
  }

  if (empty || res.status === 204) {
    return undefined as T;
  }

  const text = await res.text();
  if (!text) {
    return undefined as T;
  }

  return JSON.parse(text) as T;
}

export const api = {
  get: <T>(path: string, init?: RequestOptions) =>
    apiFetch<T>(path, { ...init, method: "GET" }),
  post: <T>(path: string, body?: unknown, init?: RequestOptions) =>
    apiFetch<T>(path, { ...init, method: "POST", body }),
  patch: <T>(path: string, body?: unknown, init?: RequestOptions) =>
    apiFetch<T>(path, { ...init, method: "PATCH", body }),
  delete: <T>(path: string, init?: RequestOptions) =>
    apiFetch<T>(path, { ...init, method: "DELETE" }),
};
