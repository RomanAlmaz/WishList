"use client";

import { useState } from "react";
import {
  Button,
  FieldError,
  Form,
  Input,
  Label,
  Spinner,
  TextField,
} from "@heroui/react";
import { ApiError, getErrorText } from "@/lib/api";
import { errors, labels } from "@/lib/copy";
import type { AuthMode, User } from "@/lib/types";

export type AuthFormProps = {
  mode: AuthMode;
  onSubmit: (email: string, password: string) => Promise<User | void>;
  onSwitchMode?: () => void;
  switchHref?: string;
  className?: string;
};

export function AuthForm({
  mode,
  onSubmit,
  onSwitchMode,
  switchHref,
  className,
}: AuthFormProps) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    email?: string;
    password?: string;
  }>({});

  const isLogin = mode === "login";
  const submitLabel = isLogin
    ? labels.auth.loginSubmit
    : labels.auth.registerSubmit;
  const switchLabel = isLogin ? labels.auth.toRegister : labels.auth.toLogin;

  const validate = () => {
    const next: { email?: string; password?: string } = {};
    if (!email.trim()) next.email = errors.field.required;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = errors.field.email;
    }
    if (!password) next.password = errors.field.required;
    else if (!isLogin && password.length < 8) {
      next.password = errors.field.password;
    }
    setFieldErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    if (!validate()) return;
    setPending(true);
    try {
      await onSubmit(email.trim(), password);
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.code === "EMAIL_TAKEN") {
          setFormError(errors.email_taken);
        } else if (
          err.code === "UNAUTHORIZED" ||
          err.messageKey === "errors.login_failed"
        ) {
          setFormError(errors.login_failed);
        } else if (err.code === "VALIDATION_ERROR") {
          setFormError(errors.validation);
        } else {
          setFormError(getErrorText(err));
        }
      } else {
        setFormError(getErrorText(err));
      }
    } finally {
      setPending(false);
    }
  };

  return (
    <Form
      className={className}
      onSubmit={(e) => void handleSubmit(e)}
      style={{
        width: "100%",
        maxWidth: 400,
        display: "flex",
        flexDirection: "column",
        gap: "var(--wl-space-3)",
      }}
    >
      <TextField
        name="email"
        type="email"
        value={email}
        onChange={setEmail}
        isRequired
        isInvalid={Boolean(fieldErrors.email)}
        fullWidth
        autoComplete="email"
      >
        <Label>{labels.auth.email}</Label>
        <Input />
        {fieldErrors.email ? (
          <FieldError>{fieldErrors.email}</FieldError>
        ) : null}
      </TextField>

      <TextField
        name="password"
        type="password"
        value={password}
        onChange={setPassword}
        isRequired
        isInvalid={Boolean(fieldErrors.password)}
        fullWidth
        autoComplete={isLogin ? "current-password" : "new-password"}
      >
        <Label>{labels.auth.password}</Label>
        <Input />
        {fieldErrors.password ? (
          <FieldError>{fieldErrors.password}</FieldError>
        ) : null}
      </TextField>

      {formError ? (
        <p
          role="alert"
          style={{
            margin: 0,
            color: "var(--wl-danger)",
            fontSize: "var(--wl-text-sm)",
          }}
        >
          {formError}
        </p>
      ) : null}

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isDisabled={pending}
      >
        {pending ? <Spinner size="sm" color="current" /> : null}
        {submitLabel}
      </Button>

      {switchHref ? (
        <a
          href={switchHref}
          style={{
            color: "var(--wl-accent)",
            fontSize: "var(--wl-text-sm)",
            textAlign: "center",
            textDecoration: "none",
          }}
        >
          {switchLabel}
        </a>
      ) : onSwitchMode ? (
        <button
          type="button"
          onClick={onSwitchMode}
          style={{
            background: "none",
            border: "none",
            padding: 0,
            color: "var(--wl-accent)",
            fontSize: "var(--wl-text-sm)",
            cursor: "pointer",
            fontFamily: "inherit",
          }}
        >
          {switchLabel}
        </button>
      ) : null}
    </Form>
  );
}
