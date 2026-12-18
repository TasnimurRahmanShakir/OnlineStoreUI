import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import FacebookPixel from "@/components/FacebookPixel";
import { Toaster } from "sonner";
import { getPublicSettingsAction } from "@/app/actions/settings";

export const metadata: Metadata = {
  title: "KimZone - Online Store",
  description: "Shop the latest products online",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const settings = await getPublicSettingsAction();

  return (
    <html lang="en">
      <body suppressHydrationWarning>
        <Suspense fallback={null}>
          <FacebookPixel
            pixelId={settings.facebookPixelId}
            enabled={settings.enableFacebookPixel}
          />
        </Suspense>
        {children}
        <Toaster richColors />
      </body>
    </html>
  );
}
