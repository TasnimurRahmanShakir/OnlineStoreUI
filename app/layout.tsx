import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import FacebookPixel from "@/components/FacebookPixel";
import { Toaster } from "sonner";
import { QueryProvider } from "@/components/providers/query-provider";
import { getPublicSettingsAction } from "@/app/actions/settings";

export const metadata: Metadata = {
  title: {
    default: "RabbitHome - Online Store",
    template: "%s | RabbitHome",
  },
  description: "Shop the latest quality products online at RabbitHome.",
  openGraph: {
    title: "RabbitHome - Online Store",
    description: "Shop the latest quality products online at RabbitHome.",
    siteName: "RabbitHome",
    type: "website",
  },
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
        <QueryProvider>{children}</QueryProvider>
        <Toaster richColors />
      </body>
    </html>
  );
}
