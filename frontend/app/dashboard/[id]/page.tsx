"use client";

import Link from "next/link";
import { use, useEffect } from "react";
import { useRouter } from "next/navigation";
import { AddItemPanel } from "@/components/AddItemPanel";
import { OwnerItemCard } from "@/components/OwnerItemCard";
import { SiteHeader } from "@/components/SiteHeader";
import { WishlistSettings } from "@/components/WishlistSettings";
import { useAuth } from "@/hooks/useAuth";
import { useWishlistDetail } from "@/hooks/useWishlistDetail";
import { errors, labels } from "@/lib/copy";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default function DashboardWishlistPage({ params }: PageProps) {
  const { id } = use(params);
  const router = useRouter();
  const { user, signOut } = useAuth();
  const {
    wishlist,
    status,
    error,
    saveSettings,
    parse,
    addItem,
    patchItem,
    removeItem,
    refresh,
    reload,
  } = useWishlistDetail(id);

  useEffect(() => {
    if (status === "error" && error === errors.not_found) {
      router.replace("/dashboard");
    }
  }, [status, error, router]);

  return (
    <div className="flex min-h-full flex-col bg-[var(--wl-bg)]">
      <div className="mx-auto w-full max-w-[800px] px-4 md:px-6">
        <SiteHeader
          userEmail={user?.email}
          showDashboard
          onLogout={() => void signOut().then(() => router.replace("/login"))}
        />
      </div>
      <main className="mx-auto flex w-full max-w-[800px] flex-col gap-5 px-4 py-4 md:px-6 md:py-6">
        <Link
          href="/dashboard"
          className="w-fit text-[length:var(--wl-text-sm)] font-medium text-[var(--wl-fg-muted)] hover:text-[var(--wl-fg)]"
        >
          {labels.nav.dashboard}
        </Link>

        {status === "loading" || !wishlist ? (
          <div className="flex flex-col gap-3">
            <div
              className="rounded-[var(--wl-radius)] bg-[var(--wl-bg-muted)]"
              style={{ height: 120 }}
            />
            <div
              className="rounded-[var(--wl-radius)] bg-[var(--wl-bg-muted)]"
              style={{ height: 160 }}
            />
          </div>
        ) : (
          <>
            <WishlistSettings
              wishlist={wishlist}
              onSave={saveSettings}
            />

            <AddItemPanel
              wishlistId={wishlist.id}
              onParse={parse}
              onCreate={addItem}
              onCreated={() => undefined}
            />

            {wishlist.items.length === 0 ? (
              <p className="text-[length:var(--wl-text-sm)] text-[var(--wl-fg-muted)]">
                {labels.item.emptyOwner}
              </p>
            ) : (
              <ul className="flex flex-col gap-2">
                {wishlist.items.map((item, index) => (
                  <li key={item.id}>
                    <OwnerItemCard
                      item={item}
                      staggerIndex={index}
                      onEdit={async (it, patch) => {
                        await patchItem(it.id, patch);
                      }}
                      onDelete={async (it) => {
                        await removeItem(it.id);
                      }}
                      onRefresh={async (it) => {
                        await refresh(it.id);
                      }}
                    />
                  </li>
                ))}
              </ul>
            )}
          </>
        )}

        {status === "error" && error ? (
          <button
            type="button"
            className="text-left text-[length:var(--wl-text-sm)] text-[var(--wl-danger)]"
            onClick={() => void reload()}
          >
            {error}
          </button>
        ) : null}
      </main>
    </div>
  );
}
