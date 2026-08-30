"use client";

import { useState } from "react";
import { Button, Spinner } from "@heroui/react";
import { labels } from "@/lib/copy";
import type { ReservationStatus } from "@/lib/types";

export type ReserveButtonProps = {
  status: ReservationStatus;
  pending?: boolean;
  onReserve?: () => void | Promise<void>;
  onRelease?: () => void | Promise<void>;
  className?: string;
  fullWidth?: boolean;
};

export function ReserveButton({
  status,
  pending = false,
  onReserve,
  onRelease,
  className,
  fullWidth = true,
}: ReserveButtonProps) {
  const [flash, setFlash] = useState(false);
  const [shake, setShake] = useState(false);

  if (status === "reserved") return null;

  const isMine = status === "mine";
  const label = isMine ? labels.public.release : labels.public.reserve;
  const variant = isMine ? "secondary" : "primary";

  const handlePress = async () => {
    try {
      if (isMine) {
        await onRelease?.();
      } else {
        await onReserve?.();
      }
      setFlash(true);
      window.setTimeout(() => setFlash(false), 160);
    } catch {
      setShake(true);
      window.setTimeout(() => setShake(false), 160);
    }
  };

  return (
    <Button
      variant={variant}
      fullWidth={fullWidth}
      isDisabled={pending}
      onPress={() => void handlePress()}
      className={[
        className,
        flash ? "wl-reserve-pop" : "",
        shake ? "wl-shake" : "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {pending ? <Spinner size="sm" color="current" /> : null}
      {label}
    </Button>
  );
}
