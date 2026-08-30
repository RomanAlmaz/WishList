"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { SiteHeader } from "@/components/SiteHeader";
import { useAuth } from "@/hooks/useAuth";
import { labels } from "@/lib/copy";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signIn } = useAuth({ auto: false });
  const next = searchParams.get("next") || "/dashboard";

  return (
    <AuthForm
      mode="login"
      switchHref="/register"
      onSubmit={async (email, password) => {
        await signIn(email, password);
        router.replace(next.startsWith("/") ? next : "/dashboard");
      }}
    />
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-full flex-col bg-[var(--wl-bg)]">
      <div className="mx-auto w-full max-w-[800px] px-4 md:px-6">
        <SiteHeader showLogin={false} />
      </div>
      <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center px-4 py-10">
        <h1 className="mb-5 text-[length:var(--wl-text-xl)] font-semibold text-[var(--wl-fg)]">
          {labels.auth.loginSubmit}
        </h1>
        <Suspense fallback={null}>
          <LoginForm />
        </Suspense>
      </main>
    </div>
  );
}
