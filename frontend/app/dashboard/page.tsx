"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@heroui/react";
import { CreateWishlistDialog } from "@/components/CreateWishlistDialog";
import { SiteHeader } from "@/components/SiteHeader";
import { WishlistList } from "@/components/WishlistList";
import { useAuth } from "@/hooks/useAuth";
import { useWishlists } from "@/hooks/useWishlists";
import { labels } from "@/lib/copy";

export default function DashboardPage() {
  const router = useRouter();
  const { user, signOut } = useAuth();
  const { items, status, error, create, reload } = useWishlists();
  const [createOpen, setCreateOpen] = useState(false);

  return (
    <div className="flex min-h-full flex-col bg-[var(--wl-bg)]">
      <div className="mx-auto w-full max-w-[800px] px-4 md:px-6">
        <SiteHeader
          userEmail={user?.email}
          showDashboard
          onLogout={() => void signOut().then(() => router.replace("/login"))}
        />
      </div>
      <main className="mx-auto w-full max-w-[800px] px-4 py-4 md:px-6 md:py-6">
        <div className="mb-5 flex items-center justify-between gap-3">
          <h1 className="text-[length:var(--wl-text-xl)] font-semibold text-[var(--wl-fg)]">
            {labels.dashboard.title}
          </h1>
          {items.length > 0 ? (
            <Button variant="primary" onPress={() => setCreateOpen(true)}>
              {labels.dashboard.create}
            </Button>
          ) : null}
        </div>

        {error ? (
          <button
            type="button"
            className="mb-4 text-left text-[length:var(--wl-text-sm)] text-[var(--wl-danger)]"
            onClick={() => void reload()}
          >
            {error}
          </button>
        ) : null}

        <WishlistList
          items={items}
          loading={status === "loading"}
          hrefFor={(item) => `/dashboard/${item.id}`}
          onCreateClick={() => setCreateOpen(true)}
        />

        <CreateWishlistDialog
          isOpen={createOpen}
          onOpenChange={setCreateOpen}
          onCreate={create}
          onCreated={(wishlist) => {
            router.push(`/dashboard/${wishlist.id}`);
          }}
        />
      </main>
    </div>
  );
}
