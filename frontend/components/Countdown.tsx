"use client";

import { formatCountdown } from "@/lib/format";

export type CountdownProps = {
  days: number;
  birthdayDate?: string;
  className?: string;
};

export function Countdown({ days, className }: CountdownProps) {
  const text = formatCountdown(days);
  return (
    <p
      className={className}
      style={{
        margin: 0,
        fontSize: "var(--wl-text-sm)",
        fontWeight: 500,
        color: "var(--wl-on-bg-muted)",
        fontVariantNumeric: "tabular-nums",
      }}
      aria-label={text}
    >
      {text}
    </p>
  );
}
