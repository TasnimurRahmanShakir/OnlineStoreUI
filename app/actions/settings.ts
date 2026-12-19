"use server";

import { cache } from "react";
import { revalidateTag } from "next/cache";
import { api } from "@/lib/api-client";
import { AdminStoreSettings, PublicStoreSettings } from "@/lib/types";

export const getPublicSettingsAction = cache(async (): Promise<PublicStoreSettings> => {
  const result = await api.get<PublicStoreSettings>("/Settings/public", {
    skipAuth: true,
    next: { tags: ["store-settings"], revalidate: 300 },
  });

  if (result.success && result.data) {
    return result.data;
  }


  return {
    storeName: "RabbitHome",
    supportPhone: null,
    currencyCode: "BDT",
    defaultDeliveryInsideDhaka: 60,
    defaultDeliveryOutsideDhaka: 120,
    enableFacebookPixel: false,
    facebookPixelId: null,
  };
});

export async function getAdminSettingsAction() {
  return await api.get<AdminStoreSettings>("/Settings/admin", { cache: "no-store" });
}

export async function updateAdminSettingsAction(payload: unknown) {
  const result = await api.put("/Settings/admin", payload);
  if (result.success) {
    revalidateTag("store-settings", "max");
  }
  return result;
}

export async function testTelegramAlertAction() {
  return await api.post("/Settings/test-telegram", {});
}
