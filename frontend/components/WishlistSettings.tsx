"use client";

import { useEffect, useState } from "react";
import {
  Button,
  Input,
  Label,
  Spinner,
  TextField,
  toast,
} from "@heroui/react";
import { getErrorText } from "@/lib/api";
import { errors, labels } from "@/lib/copy";
import { BG_SWATCHES, DEFAULT_WISHLIST_BG } from "@/lib/format";
import type { UpdateWishlistBody, WishlistDetail } from "@/lib/types";

export type WishlistSettingsProps = {
  wishlist: Pick<
    WishlistDetail,
    "id" | "slug" | "title" | "birthday_date" | "background_color"
  >;
  onSave: (body: UpdateWishlistBody) => Promise<unknown>;
  publicBaseUrl?: string;
  className?: string;
};

export function WishlistSettings({
  wishlist,
  onSave,
  publicBaseUrl = "",
  className,
}: WishlistSettingsProps) {
  const [title, setTitle] = useState(wishlist.title);
  const [birthday, setBirthday] = useState(wishlist.birthday_date);
  const [bgColor, setBgColor] = useState(
    wishlist.background_color || DEFAULT_WISHLIST_BG,
  );
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    setTitle(wishlist.title);
    setBirthday(wishlist.birthday_date);
    setBgColor(wishlist.background_color || DEFAULT_WISHLIST_BG);
  }, [wishlist.title, wishlist.birthday_date, wishlist.background_color]);

  const publicUrl = `${publicBaseUrl}/${wishlist.slug}`;

  const handleCopy = async () => {
    try {
      const absolute =
        typeof window !== "undefined"
          ? `${window.location.origin}/${wishlist.slug}`
          : publicUrl;
      await navigator.clipboard.writeText(absolute);
      toast.success(errors.toast.linkCopied);
    } catch {
      toast.danger(errors.server);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        title: title.trim(),
        birthday_date: birthday,
        background_color: bgColor,
      });
      toast.success(errors.toast.saved);
    } catch (err) {
      toast.danger(getErrorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      className={className}
      style={{
        display: "flex",
        flexDirection: "column",
        gap: "var(--wl-space-4)",
      }}
    >
      <TextField name="title" value={title} onChange={setTitle} fullWidth>
        <Label>{labels.wishlist.title}</Label>
        <Input />
      </TextField>

      <TextField
        name="birthday"
        value={birthday}
        onChange={setBirthday}
        fullWidth
      >
        <Label>{labels.wishlist.birthday}</Label>
        <Input type="date" />
      </TextField>

      <div>
        <p
          style={{
            margin: "0 0 var(--wl-space-2)",
            fontSize: "var(--wl-text-sm)",
            color: "var(--wl-fg-muted)",
          }}
        >
          {labels.wishlist.bgColor}
        </p>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "var(--wl-space-2)",
            alignItems: "center",
          }}
        >
          {BG_SWATCHES.map((swatch) => (
            <button
              key={swatch}
              type="button"
              aria-label={swatch}
              onClick={() => setBgColor(swatch)}
              style={{
                width: 28,
                height: 28,
                borderRadius: "var(--wl-radius-sm)",
                background: swatch,
                border:
                  bgColor.toLowerCase() === swatch.toLowerCase()
                    ? "2px solid var(--wl-accent)"
                    : "1px solid var(--wl-border)",
                cursor: "pointer",
                padding: 0,
              }}
            />
          ))}
          <input
            type="color"
            value={bgColor.length === 7 ? bgColor : DEFAULT_WISHLIST_BG}
            onChange={(e) => setBgColor(e.target.value)}
            aria-label={labels.wishlist.bgColor}
            style={{
              width: 36,
              height: 28,
              border: "1px solid var(--wl-border)",
              borderRadius: "var(--wl-radius-sm)",
              background: "transparent",
              cursor: "pointer",
            }}
          />
          <div
            aria-hidden
            style={{
              marginLeft: "var(--wl-space-2)",
              width: 48,
              height: 28,
              borderRadius: "var(--wl-radius-sm)",
              background: bgColor,
              border: "1px solid var(--wl-border)",
            }}
          />
        </div>
      </div>

      <div
        style={{
          display: "flex",
          gap: "var(--wl-space-2)",
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <div style={{ flex: 1, minWidth: 0 }}>
          <p
            style={{
              margin: "0 0 var(--wl-space-1)",
              fontSize: "var(--wl-text-sm)",
              color: "var(--wl-fg-muted)",
            }}
          >
            {labels.wishlist.publicLink}
          </p>
          <code
            style={{
              display: "block",
              fontFamily: "var(--wl-font-mono)",
              fontSize: "var(--wl-text-sm)",
              overflow: "hidden",
              textOverflow: "ellipsis",
              whiteSpace: "nowrap",
              color: "var(--wl-fg)",
            }}
          >
            /{wishlist.slug}
          </code>
        </div>
        <Button variant="secondary" size="sm" onPress={() => void handleCopy()}>
          {labels.wishlist.copyLink}
        </Button>
      </div>

      <Button
        variant="primary"
        isDisabled={saving || !title.trim() || !birthday}
        onPress={() => void handleSave()}
      >
        {saving ? <Spinner size="sm" color="current" /> : null}
        {labels.wishlist.save}
      </Button>
    </section>
  );
}
