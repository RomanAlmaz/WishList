"use client";

import { Button } from "@heroui/react";
import { labels } from "@/lib/copy";

export type SiteHeaderProps = {
  brandHref?: string;
  brandLabel?: string;
  userEmail?: string | null;
  onLogout?: () => void | Promise<void>;
  showDashboard?: boolean;
  showLogin?: boolean;
  className?: string;
};

export function SiteHeader({
  brandHref = "/",
  brandLabel = "WishList",
  userEmail,
  onLogout,
  showDashboard = false,
  showLogin = false,
  className,
}: SiteHeaderProps) {
  return (
    <header
      className={className}
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        gap: "var(--wl-space-3)",
        paddingBlock: "var(--wl-space-3)",
        minHeight: 48,
      }}
    >
      <a
        href={brandHref}
        style={{
          fontFamily: "var(--wl-font-display)",
          fontWeight: 700,
          fontSize: "var(--wl-text-lg)",
          color: "var(--wl-fg)",
          textDecoration: "none",
          letterSpacing: "var(--wl-tracking-display)",
        }}
      >
        {brandLabel}
      </a>

      <nav
        style={{
          display: "flex",
          alignItems: "center",
          gap: "var(--wl-space-2)",
        }}
      >
        {showDashboard ? (
          <a
            href="/dashboard"
            style={{
              fontSize: "var(--wl-text-sm)",
              color: "var(--wl-fg-muted)",
              textDecoration: "none",
            }}
          >
            {labels.nav.dashboard}
          </a>
        ) : null}
        {showLogin ? (
          <a
            href="/login"
            style={{
              fontSize: "var(--wl-text-sm)",
              color: "var(--wl-accent)",
              textDecoration: "none",
              fontWeight: 500,
            }}
          >
            {labels.nav.login}
          </a>
        ) : null}
        {userEmail ? (
          <>
            <span
              style={{
                fontSize: "var(--wl-text-sm)",
                color: "var(--wl-fg-muted)",
                maxWidth: 160,
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {userEmail}
            </span>
            {onLogout ? (
              <Button
                variant="ghost"
                size="sm"
                onPress={() => void onLogout()}
              >
                {labels.nav.logout}
              </Button>
            ) : null}
          </>
        ) : null}
      </nav>
    </header>
  );
}
