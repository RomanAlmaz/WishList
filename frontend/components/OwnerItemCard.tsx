"use client";

import { useState } from "react";
import {
  Button,
  Dropdown,
  Input,
  Label,
  Modal,
  Spinner,
  TextField,
  toast,
  useOverlayState,
} from "@heroui/react";
import { errors, labels } from "@/lib/copy";
import { getErrorText } from "@/lib/api";
import { formatPrice, stockLabel } from "@/lib/format";
import { getReservationStatus, type OwnerWishItem } from "@/lib/types";

export type OwnerItemCardProps = {
  item: OwnerWishItem;
  onEdit?: (
    item: OwnerWishItem,
    patch: { title: string; notes: string | null; image_url: string | null },
  ) => void | Promise<void>;
  onDelete?: (item: OwnerWishItem) => void | Promise<void>;
  onRefresh?: (item: OwnerWishItem) => void | Promise<void>;
  staggerIndex?: number;
  className?: string;
};

export function OwnerItemCard({
  item,
  onEdit,
  onDelete,
  onRefresh,
  staggerIndex = 0,
  className,
}: OwnerItemCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [title, setTitle] = useState(item.title);
  const [notes, setNotes] = useState(item.notes ?? "");
  const [imageUrl, setImageUrl] = useState(item.image_url ?? "");

  const editState = useOverlayState();
  const deleteState = useOverlayState();

  const status = getReservationStatus(item);
  const offer = item.best_offer;
  const priceText = formatPrice(offer?.price, offer?.currency);
  const stockText = stockLabel(offer?.stock_status);
  const stagger = Math.min(staggerIndex, 4);

  const openEdit = () => {
    setTitle(item.title);
    setNotes(item.notes ?? "");
    setImageUrl(item.image_url ?? "");
    editState.open();
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await onRefresh?.(item);
    } catch (err) {
      toast.danger(getErrorText(err));
    } finally {
      setRefreshing(false);
    }
  };

  const handleSaveEdit = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      await onEdit?.(item, {
        title: title.trim(),
        notes: notes.trim() || null,
        image_url: imageUrl.trim() || null,
      });
      editState.close();
      toast.success(errors.toast.saved);
    } catch (err) {
      toast.danger(getErrorText(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    setSaving(true);
    try {
      await onDelete?.(item);
      deleteState.close();
      toast.success(errors.toast.deleted);
    } catch (err) {
      toast.danger(getErrorText(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <article
        className={["wl-card-enter", className].filter(Boolean).join(" ")}
        data-stagger={stagger}
        style={{
          display: "flex",
          gap: "var(--wl-space-3)",
          alignItems: "flex-start",
          background: "var(--wl-bg-elevated)",
          border: "1px solid var(--wl-border)",
          borderRadius: "var(--wl-radius)",
          padding: "var(--wl-space-2)",
          boxShadow: "var(--wl-shadow-sm)",
        }}
      >
        <div className="wl-item-media wl-item-media--sm">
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

        <div style={{ flex: 1, minWidth: 0 }}>
          <div
            style={{
              display: "flex",
              alignItems: "flex-start",
              gap: "var(--wl-space-2)",
            }}
          >
            <h3
              style={{
                margin: 0,
                flex: 1,
                fontSize: "var(--wl-text-md)",
                fontWeight: 600,
                lineHeight: "var(--wl-leading-snug)",
              }}
            >
              {item.title}
            </h3>

            <Dropdown>
              <Button
                aria-label="menu"
                variant="ghost"
                size="sm"
                isIconOnly
                isDisabled={refreshing}
              >
                {refreshing ? <Spinner size="sm" /> : "···"}
              </Button>
              <Dropdown.Popover>
                <Dropdown.Menu
                  onAction={(key) => {
                    if (key === "edit") openEdit();
                    if (key === "refresh") void handleRefresh();
                    if (key === "delete") deleteState.open();
                  }}
                >
                  <Dropdown.Item id="edit" textValue={labels.item.edit}>
                    <Label>{labels.item.edit}</Label>
                  </Dropdown.Item>
                  <Dropdown.Item id="refresh" textValue={labels.item.refresh}>
                    <Label>{labels.item.refresh}</Label>
                  </Dropdown.Item>
                  <Dropdown.Item id="delete" textValue={labels.item.delete}>
                    <Label>{labels.item.delete}</Label>
                  </Dropdown.Item>
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown>
          </div>

          <div
            style={{
              marginTop: "var(--wl-space-1)",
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
              <span>{labels.public.reserved}</span>
            ) : null}
          </div>
        </div>
      </article>

      <Modal state={editState}>
        <Modal.Backdrop>
          <Modal.Container>
            <Modal.Dialog className="sm:max-w-[400px]">
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>{labels.item.edit}</Modal.Heading>
              </Modal.Header>
              <Modal.Body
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
                  fullWidth
                >
                  <Label>{labels.item.title}</Label>
                  <Input />
                </TextField>
                <TextField
                  name="image"
                  value={imageUrl}
                  onChange={setImageUrl}
                  fullWidth
                >
                  <Label>{labels.item.image}</Label>
                  <Input />
                </TextField>
                <TextField
                  name="notes"
                  value={notes}
                  onChange={setNotes}
                  fullWidth
                >
                  <Label>{labels.item.notes}</Label>
                  <Input />
                </TextField>
              </Modal.Body>
              <Modal.Footer>
                <Button
                  variant="primary"
                  isDisabled={saving || !title.trim()}
                  onPress={() => void handleSaveEdit()}
                >
                  {saving ? <Spinner size="sm" color="current" /> : null}
                  {labels.wishlist.save}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>

      <Modal state={deleteState}>
        <Modal.Backdrop>
          <Modal.Container>
            <Modal.Dialog className="sm:max-w-[360px]">
              <Modal.CloseTrigger />
              <Modal.Header>
                <Modal.Heading>{labels.item.delete}</Modal.Heading>
              </Modal.Header>
              <Modal.Body>
                <p style={{ margin: 0, color: "var(--wl-fg-muted)" }}>
                  {item.title}
                </p>
              </Modal.Body>
              <Modal.Footer>
                <Button
                  variant="danger"
                  isDisabled={saving}
                  onPress={() => void handleDelete()}
                >
                  {saving ? <Spinner size="sm" color="current" /> : null}
                  {labels.item.delete}
                </Button>
              </Modal.Footer>
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </Modal>
    </>
  );
}
