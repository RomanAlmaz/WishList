"use client";

import { useState } from "react";
import { Button, toast } from "@heroui/react";
import { getErrorText } from "@/lib/api";
import { errors, labels } from "@/lib/copy";
import { formatPrice, stockLabel } from "@/lib/format";
import {
  getReservationStatus,
  type PublicWishItem,
} from "@/lib/types";
import { ReserveButton } from "./ReserveButton";

export type WishItemCardProps = {
  item: PublicWishItem;
  onReserve?: (item: PublicWishItem) => void | Promise<void>;
  onRelease?: (item: PublicWishItem) => void | Promise<void>;
  staggerIndex?: number;
  className?: string;
};

export function WishItemCard({
  item,
  onReserve,
  onRelease,
  staggerIndex = 0,
  className,
}: WishItemCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [pending, setPending] = useState(false);
  const status = getReservationStatus(item);
  const offer = item.best_offer;
  const priceText = formatPrice(offer?.price, offer?.currency);
  const stockText = stockLabel(offer?.stock_status);
  const buyUrl = offer?.url ?? item.source_url;
  const showBuy = Boolean(buyUrl);
  const showReserve = status !== "reserved";
  const stagger = Math.min(staggerIndex, 4);

  const handleReserve = async () => {
    if (!onReserve) return;
    setPending(true);
    try {
      await onReserve(item);
      toast.success(errors.toast.reserved);
    } catch (err) {
      toast.danger(getErrorText(err));
      throw err;
    } finally {
      setPending(false);
    }
  };

  const handleRelease = async () => {
    if (!onRelease) return;
    setPending(true);
    try {
      await onRelease(item);
      toast.success(errors.toast.released);
    } catch (err) {
      toast.danger(getErrorText(err));
      throw err;
    } finally {
      setPending(false);
    }
  };

  return (
    <article
      className={["wl-card-enter", className].filter(Boolean).join(" ")}
      data-stagger={stagger}
      style={{
        background: "var(--wl-surface-public)",
        borderRadius: "var(--wl-radius-lg)",
        border: "1px solid var(--wl-border)",
        boxShadow: "var(--wl-shadow-card)",
        overflow: "hidden",
        color: "var(--wl-fg)",
        display: "flex",
        flexDirection: "column",
        height: "100%",
      }}
    >
      <div
        className="wl-item-media"
        aria-hidden={!(item.image_url && !imgFailed)}
      >
        {item.image_url && !imgFailed ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={item.image_url}
            alt=""
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
          />
        ) : null}
      </div>

      <div
        style={{
          padding: "var(--wl-space-3)",
          display: "flex",
          flexDirection: "column",
          gap: "var(--wl-space-2)",
          flex: 1,
        }}
      >
        <h3
          style={{
            margin: 0,
            fontSize: "var(--wl-text-md)",
            fontWeight: 600,
            lineHeight: "var(--wl-leading-snug)",
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {item.title}
        </h3>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "var(--wl-space-2)",
            fontSize: "var(--wl-text-sm)",
            color: "var(--wl-fg-muted)",
          }}
        >
          {priceText ? <span>{priceText}</span> : null}
          {stockText ? <span>{stockText}</span> : null}
          {status !== "free" ? (
            <span
              style={{
                background: "var(--wl-accent-subtle)",
                color: "var(--wl-accent)",
                borderRadius: "var(--wl-radius-sm)",
                padding: "0 var(--wl-space-1-5)",
                fontSize: "var(--wl-text-xs)",
                fontWeight: 500,
                lineHeight: "1.6",
              }}
            >
              {labels.public.reserved}
            </span>
          ) : null}
        </div>

        {item.notes ? (
          <p
            style={{
              margin: 0,
              fontSize: "var(--wl-text-sm)",
              color: "var(--wl-fg-muted)",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
              overflow: "hidden",
            }}
          >
            {item.notes}
          </p>
        ) : null}

        <div
          style={{
            display: "flex",
            gap: "var(--wl-space-2)",
            marginTop: "auto",
            paddingTop: "var(--wl-space-1)",
          }}
        >
          {showBuy ? (
            <Button
              variant="outline"
              fullWidth
              onPress={() => {
                if (buyUrl) window.open(buyUrl, "_blank", "noopener,noreferrer");
              }}
            >
              {labels.public.buy}
            </Button>
          ) : null}
          {showReserve ? (
            <ReserveButton
              status={status}
              pending={pending}
              onReserve={handleReserve}
              onRelease={handleRelease}
              fullWidth
            />
          ) : null}
        </div>
      </div>
    </article>
  );
}
