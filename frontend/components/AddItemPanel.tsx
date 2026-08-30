"use client";

import { useState } from "react";
import {
  Button,
  FieldError,
  Input,
  Label,
  Spinner,
  Tabs,
  TextField,
  toast,
} from "@heroui/react";
import { getErrorText } from "@/lib/api";
import { errors, labels } from "@/lib/copy";
import type { CreateItemBody, OwnerWishItem, ParsePreview } from "@/lib/types";

type Mode = "link" | "manual";

export type AddItemPanelProps = {
  wishlistId: string;
  onParse: (url: string) => Promise<ParsePreview>;
  onCreated: (item: OwnerWishItem) => void | Promise<void>;
  onCreate: (body: CreateItemBody) => Promise<OwnerWishItem>;
  className?: string;
};

export function AddItemPanel({
  wishlistId: _wishlistId,
  onParse,
  onCreated,
  onCreate,
  className,
}: AddItemPanelProps) {
  const [mode, setMode] = useState<Mode>("link");
  const [url, setUrl] = useState("");
  const [title, setTitle] = useState("");
  const [price, setPrice] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [notes, setNotes] = useState("");
  const [currency, setCurrency] = useState("RUB");
  const [parsing, setParsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [previewReady, setPreviewReady] = useState(false);
  const [parseError, setParseError] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | null>(null);

  const resetFields = () => {
    setUrl("");
    setTitle("");
    setPrice("");
    setImageUrl("");
    setSourceUrl("");
    setNotes("");
    setCurrency("RUB");
    setPreviewReady(false);
    setParseError(null);
    setTitleError(null);
  };

  const handleParse = async () => {
    if (!url.trim()) {
      setParseError(errors.field.required);
      return;
    }
    setParsing(true);
    setParseError(null);
    try {
      const preview = await onParse(url.trim());
      const nextTitle = preview.title?.trim() || "";
      const nextPrice =
        preview.price != null && String(preview.price).trim() !== ""
          ? String(preview.price).replace(/\.00$/, "")
          : "";
      const nextImage = preview.image_url?.trim() || "";
      setTitle(nextTitle);
      setPrice(nextPrice);
      setImageUrl(nextImage);
      setSourceUrl(preview.source_url || url.trim());
      setCurrency(preview.currency ?? "RUB");
      setPreviewReady(true);
      if (preview.needs_manual || !preview.ok) {
        setParseError(errors.parse_failed);
      }
    } catch (err) {
      setParseError(getErrorText(err));
      setSourceUrl(url.trim());
      setPreviewReady(true);
    } finally {
      setParsing(false);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      setTitleError(errors.field.required);
      return;
    }
    setTitleError(null);
    setSaving(true);
    try {
      const body: CreateItemBody = {
        title: title.trim(),
        image_url: imageUrl.trim() || null,
        source_url: (sourceUrl || url).trim() || null,
        notes: notes.trim() || null,
        price: price.trim() || null,
        currency: currency || "RUB",
        offer_url: (sourceUrl || url).trim() || null,
      };
      const item = await onCreate(body);
      await onCreated(item);
      resetFields();
      setMode(mode);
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
        background: "var(--wl-bg-elevated)",
        border: "1px solid var(--wl-border)",
        borderRadius: "var(--wl-radius-lg)",
        padding: "var(--wl-space-4)",
        display: "flex",
        flexDirection: "column",
        gap: "var(--wl-space-3)",
      }}
    >
      <Tabs
        selectedKey={mode}
        onSelectionChange={(key) => {
          setMode(String(key) as Mode);
          setParseError(null);
          setTitleError(null);
        }}
        className="w-full"
      >
        <Tabs.ListContainer className="w-full">
          <Tabs.List aria-label="add mode" className="flex w-full">
            <Tabs.Tab id="link" className="flex-1">
              {labels.item.addByLink}
              <Tabs.Indicator />
            </Tabs.Tab>
            <Tabs.Tab id="manual" className="flex-1">
              {labels.item.addManual}
              <Tabs.Indicator />
            </Tabs.Tab>
          </Tabs.List>
        </Tabs.ListContainer>
      </Tabs>

      {mode === "link" ? (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--wl-space-3)",
          }}
        >
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "var(--wl-space-2)",
              alignItems: "flex-end",
            }}
          >
            <TextField
              name="url"
              value={url}
              onChange={setUrl}
              fullWidth
              className="flex-1 min-w-[200px]"
            >
              <Label>{labels.item.url}</Label>
              <Input type="url" />
            </TextField>
            <Button
              variant="secondary"
              isDisabled={parsing}
              onPress={() => void handleParse()}
            >
              {parsing ? <Spinner size="sm" color="current" /> : null}
              {labels.item.parse}
            </Button>
          </div>

          {parsing ? (
            <div
              style={{
                display: "flex",
                gap: "var(--wl-space-3)",
                alignItems: "center",
              }}
            >
              <div
                style={{
                  width: 72,
                  height: 72,
                  borderRadius: "var(--wl-radius-sm)",
                  background: "var(--wl-bg-muted)",
                }}
              />
              <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                <div
                  style={{
                    height: 12,
                    width: "70%",
                    borderRadius: 4,
                    background: "var(--wl-bg-muted)",
                  }}
                />
                <div
                  style={{
                    height: 12,
                    width: "40%",
                    borderRadius: 4,
                    background: "var(--wl-bg-muted)",
                  }}
                />
              </div>
            </div>
          ) : null}

          {parseError ? (
            <p
              role="alert"
              style={{
                margin: 0,
                color: "var(--wl-danger)",
                fontSize: "var(--wl-text-sm)",
              }}
            >
              {parseError}
            </p>
          ) : null}

          {previewReady && !parsing ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "var(--wl-space-3)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "var(--wl-space-3)",
                }}
              >
                {imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    key={imageUrl}
                    src={imageUrl}
                    alt=""
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      // keep url in state for save; hide broken preview only
                      (e.currentTarget as HTMLImageElement).style.display = "none";
                    }}
                    style={{
                      width: 96,
                      height: 96,
                      objectFit: "cover",
                      objectPosition: "center",
                      borderRadius: "var(--wl-radius-sm)",
                      background: "var(--wl-bg-muted)",
                      flexShrink: 0,
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: 96,
                      height: 96,
                      borderRadius: "var(--wl-radius-sm)",
                      background: "var(--wl-bg-muted)",
                      flexShrink: 0,
                    }}
                  />
                )}
                <div
                  style={{
                    flex: 1,
                    minWidth: 180,
                    display: "flex",
                    flexDirection: "column",
                    gap: "var(--wl-space-2)",
                  }}
                >
                  <TextField
                    key={`title-${sourceUrl}-${title}`}
                    name="title"
                    value={title}
                    onChange={setTitle}
                    isRequired
                    isInvalid={Boolean(titleError)}
                    fullWidth
                  >
                    <Label>{labels.item.title}</Label>
                    <Input />
                    {titleError ? <FieldError>{titleError}</FieldError> : null}
                  </TextField>
                  <div>
                    <label
                      htmlFor="wl-item-price"
                      style={{
                        display: "block",
                        fontSize: "var(--wl-text-sm)",
                        color: "var(--wl-fg-muted)",
                        marginBottom: 4,
                      }}
                    >
                      {labels.item.price}
                    </label>
                    <input
                      id="wl-item-price"
                      name="price"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      inputMode="decimal"
                      style={{
                        width: "100%",
                        minHeight: 40,
                        padding: "8px 12px",
                        borderRadius: "var(--wl-radius)",
                        border: "1px solid var(--wl-border)",
                        background: "var(--wl-bg)",
                        color: "var(--wl-fg)",
                        fontSize: "var(--wl-text-md)",
                      }}
                    />
                  </div>
                </div>
              </div>
              <TextField
                name="notes"
                value={notes}
                onChange={setNotes}
                fullWidth
              >
                <Label>{labels.item.notes}</Label>
                <Input />
              </TextField>
            </div>
          ) : null}
        </div>
      ) : (
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "var(--wl-space-3)",
          }}
        >
          <TextField
            name="title"
            value={title}
            onChange={setTitle}
            isRequired
            isInvalid={Boolean(titleError)}
            fullWidth
          >
            <Label>{labels.item.title}</Label>
            <Input />
            {titleError ? <FieldError>{titleError}</FieldError> : null}
          </TextField>
          <TextField name="price" value={price} onChange={setPrice} fullWidth>
            <Label>{labels.item.price}</Label>
            <Input />
          </TextField>
          <TextField
            name="image"
            value={imageUrl}
            onChange={setImageUrl}
            fullWidth
          >
            <Label>{labels.item.image}</Label>
            <Input type="url" />
          </TextField>
          <TextField
            name="source"
            value={sourceUrl}
            onChange={setSourceUrl}
            fullWidth
          >
            <Label>{labels.item.url}</Label>
            <Input type="url" />
          </TextField>
          <TextField name="notes" value={notes} onChange={setNotes} fullWidth>
            <Label>{labels.item.notes}</Label>
            <Input />
          </TextField>
        </div>
      )}

      {(mode === "manual" || previewReady) && !parsing ? (
        <Button
          variant="primary"
          fullWidth
          isDisabled={saving}
          onPress={() => void handleSave()}
        >
          {saving ? <Spinner size="sm" color="current" /> : null}
          {labels.item.save}
        </Button>
      ) : null}
    </section>
  );
}
