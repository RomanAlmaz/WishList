"use client";

import Link from "next/link";
import { SiteHeader } from "@/components/SiteHeader";
import { useAuth } from "@/hooks/useAuth";
import { labels } from "@/lib/copy";

export default function HomePage() {
  const { isAuthenticated, user, signOut } = useAuth();

  return (
    <div className="flex min-h-full flex-col bg-[var(--wl-bg)]">
      <div className="mx-auto w-full max-w-[800px] px-4 md:px-6">
        <SiteHeader
          userEmail={user?.email}
          showDashboard={isAuthenticated}
          showLogin={!isAuthenticated}
          onLogout={isAuthenticated ? () => void signOut() : undefined}
        />
      </div>
      <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center px-4 py-12">
        <p className="wl-display text-[length:var(--wl-text-display)] font-semibold text-[var(--wl-fg)] md:text-[length:var(--wl-text-display-lg)]">
          WishList
        </p>
        <div className="mt-6 flex flex-col gap-3">
          {isAuthenticated ? (
            <Link
              href="/dashboard"
              className="inline-flex h-10 w-full items-center justify-center rounded-[var(--wl-radius)] bg-[var(--wl-accent)] px-4 text-[length:var(--wl-text-md)] font-semibold text-[var(--wl-accent-fg)] transition-colors hover:bg-[var(--wl-accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wl-ring)]"
            >
              {labels.nav.dashboard}
            </Link>
          ) : (
            <>
              <Link
                href="/login"
                className="inline-flex h-10 w-full items-center justify-center rounded-[var(--wl-radius)] bg-[var(--wl-accent)] px-4 text-[length:var(--wl-text-md)] font-semibold text-[var(--wl-accent-fg)] transition-colors hover:bg-[var(--wl-accent-hover)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--wl-ring)]"
              >
                {labels.nav.login}
              </Link>
              <Link
                href="/register"
                className="text-center text-[length:var(--wl-text-sm)] font-medium text-[var(--wl-accent)] hover:text-[var(--wl-accent-hover)]"
              >
                {labels.auth.toRegister}
              </Link>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
