"use server";

import { api } from "@/lib/api-client";

export async function getUserProfileAction() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await api.get<any>("/User/profile", { cache: "no-store" });
  if (!result.success || !result.data) {
    return null;
  }

  const data = result.data;
  return {
    id: data.id,
    fullName: data.fullName,
    email: data.email,
    phoneNumber: data.phoneNumber,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    addresses: (data.addresses || (data.address ? [data.address] : [])).map((a: any) => ({
      id: a.id,
      district: a.district,
      thana: a.thana,
      addressLine: a.addressLine,
      label: a.label,
      isDefault: a.isDefault,
    })),
  };
}
