"use client";

import { useRouter } from "next/navigation";
import { AuthForm } from "@/components/AuthForm";
import { SiteHeader } from "@/components/SiteHeader";
import { useAuth } from "@/hooks/useAuth";
import { labels } from "@/lib/copy";

export default function RegisterPage() {
  const router = useRouter();
  const { signUp } = useAuth({ auto: false });

  return (
    <div className="flex min-h-full flex-col bg-[var(--wl-bg)]">
      <div className="mx-auto w-full max-w-[800px] px-4 md:px-6">
        <SiteHeader showLogin />
      </div>
      <main className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center px-4 py-10">
        <h1 className="mb-5 text-[length:var(--wl-text-xl)] font-semibold text-[var(--wl-fg)]">
          {labels.auth.registerSubmit}
        </h1>
        <AuthForm
          mode="register"
          switchHref="/login"
          onSubmit={async (email, password) => {
            await signUp(email, password);
            router.replace("/dashboard");
          }}
        />
      </main>
    </div>
  );
}
