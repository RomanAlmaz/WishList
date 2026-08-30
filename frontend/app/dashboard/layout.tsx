"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const { status } = useAuth();

  useEffect(() => {
    if (status === "anonymous") {
      const next = pathname.startsWith("/") ? pathname : "/dashboard";
      router.replace(`/login?next=${encodeURIComponent(next)}`);
    }
  }, [status, router, pathname]);

  if (status === "loading" || status === "idle") {
    return (
      <div className="min-h-full bg-[var(--wl-bg)] px-4 py-6">
        <div
          className="mx-auto max-w-[800px] rounded-[var(--wl-radius)] bg-[var(--wl-bg-muted)]"
          style={{ height: 48 }}
        />
      </div>
    );
  }

  if (status !== "authenticated") {
    return null;
  }

  return <>{children}</>;
}
