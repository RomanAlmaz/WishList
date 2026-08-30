import type { Metadata } from "next";
import { AppToastRegion } from "@/components/AppToastRegion";
import "./globals.css";
import "@/styles/index.css";

export const metadata: Metadata = {
  title: {
    default: "WishList",
    template: "%s · WishList",
  },
  description: "WishList",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className="h-full antialiased" suppressHydrationWarning>
      <body className="flex min-h-full flex-col">
        {children}
        <AppToastRegion />
      </body>
    </html>
  );
}
