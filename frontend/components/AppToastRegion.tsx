"use client";

import { Toast } from "@heroui/react";

/** Mount once in root layout (frontend-1). */
export function AppToastRegion() {
  return <Toast.Provider placement="top end" />;
}
