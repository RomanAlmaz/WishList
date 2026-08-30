import Link from "next/link";
import { errors, labels } from "@/lib/copy";

export default function NotFound() {
  return (
    <div className="flex min-h-full flex-col items-start justify-center bg-[var(--wl-bg)] px-4 py-16">
      <p className="text-[length:var(--wl-text-lg)] font-semibold text-[var(--wl-fg)]">
        {errors.not_found}
      </p>
      <Link
        href="/"
        className="mt-4 text-[length:var(--wl-text-sm)] font-medium text-[var(--wl-accent)] hover:text-[var(--wl-accent-hover)]"
      >
        {labels.nav.home}
      </Link>
    </div>
  );
}
