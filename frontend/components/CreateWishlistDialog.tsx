"use client";

import { useState } from "react";
import {
  Button,
  FieldError,
  Input,
  Label,
  Modal,
  Spinner,
  TextField,
  useOverlayState,
} from "@heroui/react";
import { getErrorText } from "@/lib/api";
import { errors, labels } from "@/lib/copy";
import { DEFAULT_WISHLIST_BG } from "@/lib/format";
import type { CreateWishlistBody, WishlistDetail } from "@/lib/types";

export type CreateWishlistDialogProps = {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  onCreate: (body: CreateWishlistBody) => Promise<WishlistDetail>;
  onCreated?: (wishlist: WishlistDetail) => void;
};

export function CreateWishlistDialog({
  isOpen,
  onOpenChange,
  onCreate,
  onCreated,
}: CreateWishlistDialogProps) {
  const [title, setTitle] = useState("");
  const [birthday, setBirthday] = useState("");
  const [bgColor, setBgColor] = useState(DEFAULT_WISHLIST_BG);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    title?: string;
    birthday?: string;
  }>({});

  const reset = () => {
    setTitle("");
    setBirthday("");
    setBgColor(DEFAULT_WISHLIST_BG);
    setError(null);
    setFieldErrors({});
  };

  const handleOpenChange = (open: boolean) => {
    if (!open) reset();
    onOpenChange(open);
  };

  const state = useOverlayState({
    isOpen,
    onOpenChange: handleOpenChange,
  });

  const handleSubmit = async () => {
    const next: { title?: string; birthday?: string } = {};
    if (!title.trim()) next.title = errors.field.required;
    if (!birthday) next.birthday = errors.field.required;
    setFieldErrors(next);
    if (Object.keys(next).length > 0) return;

    setPending(true);
    setError(null);
    try {
      const created = await onCreate({
        title: title.trim(),
        birthday_date: birthday,
        background_color: bgColor,
      });
      reset();
      onOpenChange(false);
      onCreated?.(created);
    } catch (err) {
      setError(getErrorText(err));
    } finally {
      setPending(false);
    }
  };

  return (
    <Modal state={state}>
      <Modal.Backdrop>
        <Modal.Container>
          <Modal.Dialog className="sm:max-w-[400px]">
            <Modal.CloseTrigger />
            <Modal.Header>
              <Modal.Heading>{labels.dashboard.create}</Modal.Heading>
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
                isInvalid={Boolean(fieldErrors.title)}
                fullWidth
              >
                <Label>{labels.wishlist.title}</Label>
                <Input />
                {fieldErrors.title ? (
                  <FieldError>{fieldErrors.title}</FieldError>
                ) : null}
              </TextField>
              <TextField
                name="birthday"
                value={birthday}
                onChange={setBirthday}
                isRequired
                isInvalid={Boolean(fieldErrors.birthday)}
                fullWidth
              >
                <Label>{labels.wishlist.birthday}</Label>
                <Input type="date" />
                {fieldErrors.birthday ? (
                  <FieldError>{fieldErrors.birthday}</FieldError>
                ) : null}
              </TextField>
              <div>
                <Label>{labels.wishlist.bgColor}</Label>
                <input
                  type="color"
                  value={bgColor}
                  onChange={(e) => setBgColor(e.target.value)}
                  aria-label={labels.wishlist.bgColor}
                  style={{
                    display: "block",
                    marginTop: "var(--wl-space-2)",
                    width: 48,
                    height: 32,
                    border: "1px solid var(--wl-border)",
                    borderRadius: "var(--wl-radius-sm)",
                    background: "transparent",
                    cursor: "pointer",
                  }}
                />
              </div>
              {error ? (
                <p
                  role="alert"
                  style={{
                    margin: 0,
                    color: "var(--wl-danger)",
                    fontSize: "var(--wl-text-sm)",
                  }}
                >
                  {error}
                </p>
              ) : null}
            </Modal.Body>
            <Modal.Footer>
              <Button
                variant="primary"
                isDisabled={pending}
                onPress={() => void handleSubmit()}
              >
                {pending ? <Spinner size="sm" color="current" /> : null}
                {labels.dashboard.create}
              </Button>
            </Modal.Footer>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
