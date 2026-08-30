"use client";

import { Countdown } from "./Countdown";

export type PublicHeroProps = {
  title: string;
  daysUntilBirthday: number;
  birthdayDate: string;
  className?: string;
};

export function PublicHero({
  title,
  daysUntilBirthday,
  birthdayDate,
  className,
}: PublicHeroProps) {
  return (
    <header
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--wl-space-2)",
        alignItems: "flex-start",
      }}
    >
      <h1
        className="wl-display"
        style={{
          margin: 0,
          fontSize: "var(--wl-text-display)",
          fontWeight: 700,
          color: "var(--wl-on-bg-fg)",
        }}
      >
        {title}
      </h1>
      <Countdown days={daysUntilBirthday} birthdayDate={birthdayDate} />
    </header>
  );
}
