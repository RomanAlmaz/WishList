"use client";

import { use, useEffect, useRef } from "react";
import { FilterTabs } from "@/components/FilterTabs";
import { PublicHero } from "@/components/PublicHero";
import { WishItemGrid } from "@/components/WishItemGrid";
import { usePublicWishlist } from "@/hooks/usePublicWishlist";
import { applyPublicBgVars } from "@/lib/contrast";
import { errors } from "@/lib/copy";

type PageProps = {
  params: Promise<{ slug: string }>;
};

export default function PublicWishlistPage({ params }: PageProps) {
  const { slug } = use(params);
  const rootRef = useRef<HTMLDivElement>(null);
  const {
    wishlist,
    status,
    error,
    filter,
    setFilter,
    items,
    totalCount,
    reserve,
    release,
    reload,
  } = usePublicWishlist(slug);

  useEffect(() => {
    if (!wishlist) return;
    applyPublicBgVars(rootRef.current, wishlist.background_color);
  }, [wishlist]);

  if (status === "loading") {
    return (
      <div className="min-h-full bg-[var(--wl-bg)] px-4 py-8">
        <div className="mx-auto flex max-w-[1080px] flex-col gap-4">
          <div
            className="rounded-[var(--wl-radius)] bg-[var(--wl-bg-muted)]"
            style={{ height: 40, width: "60%" }}
          />
          <div
            className="rounded-[var(--wl-radius)] bg-[var(--wl-bg-muted)]"
            style={{ height: 24, width: "30%" }}
          />
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div
                key={i}
                className="rounded-[var(--wl-radius-lg)] bg-[var(--wl-bg-muted)]"
                style={{ height: 280 }}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (status === "error" || !wishlist) {
    return (
      <div className="flex min-h-full flex-col items-start justify-center bg-[var(--wl-bg)] px-4 py-16">
        <button
          type="button"
          className="text-left text-[length:var(--wl-text-lg)] font-semibold text-[var(--wl-fg)]"
          onClick={() => void reload()}
        >
          {error ?? errors.not_found}
        </button>
      </div>
    );
  }

  return (
    <div ref={rootRef} className="min-h-full">
      <div className="mx-auto flex w-full max-w-[1080px] flex-col gap-4 px-4 py-6 md:px-6 md:py-8">
        <PublicHero
          title={wishlist.title}
          daysUntilBirthday={wishlist.days_until_birthday}
          birthdayDate={wishlist.birthday_date}
        />

        <FilterTabs value={filter} onChange={setFilter} />

        <WishItemGrid
          items={items}
          filterKey={filter}
          totalCount={totalCount}
          onReserve={async (item) => {
            await reserve(item.id);
          }}
          onRelease={async (item) => {
            await release(item.id);
          }}
        />
      </div>
    </div>
  );
}
