"use client";

import { labels } from "@/lib/copy";
import type { PublicWishItem } from "@/lib/types";
import { WishItemCard } from "./WishItemCard";

export type WishItemGridProps = {
  items: PublicWishItem[];
  filterKey?: string;
  totalCount?: number;
  onReserve?: (item: PublicWishItem) => void | Promise<void>;
  onRelease?: (item: PublicWishItem) => void | Promise<void>;
  className?: string;
};

export function WishItemGrid({
  items,
  filterKey = "all",
  totalCount,
  onReserve,
  onRelease,
  className,
}: WishItemGridProps) {
  const total = totalCount ?? items.length;

  if (total === 0) {
    return (
      <p
        className={className}
        style={{ margin: 0, color: "var(--wl-on-bg-muted)" }}
      >
        {labels.public.empty}
      </p>
    );
  }

  if (items.length === 0) {
    return (
      <p
        className={className}
        style={{ margin: 0, color: "var(--wl-on-bg-muted)" }}
      >
        {labels.public.emptyFilter}
      </p>
    );
  }

  return (
    <div
      key={filterKey}
      className={["wl-filter-fade", className].filter(Boolean).join(" ")}
      style={{
        display: "grid",
        gap: "var(--wl-space-3)",
        gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
        alignItems: "stretch",
      }}
    >
      {items.map((item, index) => (
        <WishItemCard
          key={item.id}
          item={item}
          staggerIndex={index}
          onReserve={onReserve}
          onRelease={onRelease}
          className="h-full"
        />
      ))}
    </div>
  );
}
