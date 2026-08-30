"use client";

import { Button } from "@heroui/react";
import { labels } from "@/lib/copy";
import type { WishlistSummary } from "@/lib/types";

export type WishlistListProps = {
  items: WishlistSummary[];
  loading?: boolean;
  empty?: boolean;
  onSelect?: (item: WishlistSummary) => void;
  onCreateClick?: () => void;
  hrefFor?: (item: WishlistSummary) => string;
  className?: string;
};

function formatBirthday(date: string): string {
  try {
    const d = new Date(`${date}T00:00:00`);
    return d.toLocaleDateString("ru-RU", {
      day: "numeric",
      month: "short",
    });
  } catch {
    return date;
  }
}

export function WishlistList({
  items,
  loading = false,
  empty,
  onSelect,
  onCreateClick,
  hrefFor = (item) => `/dashboard/${item.id}`,
  className,
}: WishlistListProps) {
  if (loading) {
    return (
      <div
        className={className}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "var(--wl-space-2)",
        }}
      >
        {Array.from({ length: 4 }).map((_, i) => (
          <div
            key={i}
            style={{
              height: 48,
              borderRadius: "var(--wl-radius)",
              background: "var(--wl-bg-muted)",
            }}
          />
        ))}
      </div>
    );
  }

  const isEmpty = empty ?? items.length === 0;

  if (isEmpty) {
    return (
      <div
        className={className}
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "flex-start",
          gap: "var(--wl-space-3)",
        }}
      >
        <p
          style={{
            margin: 0,
            color: "var(--wl-fg-muted)",
            fontSize: "var(--wl-text-md)",
          }}
        >
          {labels.dashboard.empty}
        </p>
        {onCreateClick ? (
          <Button variant="primary" onPress={onCreateClick}>
            {labels.dashboard.create}
          </Button>
        ) : null}
      </div>
    );
  }

  return (
    <ul
      className={className}
      style={{
        listStyle: "none",
        margin: 0,
        padding: 0,
        display: "flex",
        flexDirection: "column",
        gap: "var(--wl-space-2)",
      }}
    >
      {items.map((item) => {
        const href = hrefFor(item);
        return (
          <li key={item.id}>
            <a
              href={href}
              onClick={(e) => {
                if (onSelect) {
                  e.preventDefault();
                  onSelect(item);
                }
              }}
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "var(--wl-space-3)",
                minHeight: 48,
                padding: "var(--wl-space-2) var(--wl-space-3)",
                borderRadius: "var(--wl-radius)",
                border: "1px solid var(--wl-border)",
                background: "var(--wl-bg-elevated)",
                textDecoration: "none",
                color: "inherit",
              }}
              className="wl-focus-ring"
            >
              <span style={{ minWidth: 0 }}>
                <span
                  style={{
                    display: "block",
                    fontWeight: 600,
                    fontSize: "var(--wl-text-md)",
                    color: "var(--wl-fg)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {item.title}
                </span>
                <span
                  style={{
                    fontSize: "var(--wl-text-sm)",
                    color: "var(--wl-fg-muted)",
                  }}
                >
                  {formatBirthday(item.birthday_date)}
                  {typeof item.items_count === "number"
                    ? ` · ${item.items_count}`
                    : null}
                </span>
              </span>
              <span
                aria-hidden
                style={{ color: "var(--wl-fg-muted)", flexShrink: 0 }}
              >
                ›
              </span>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
