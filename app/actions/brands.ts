"use server";

import { cache } from "react";
import { Brand, PaginatedResult } from "@/lib/types";
import { api } from "@/lib/api-client";

export const getAllBrandsAction = cache(async (): Promise<Brand[]> => {
  const result = await api.get<PaginatedResult<Brand>>("/Product/brands", {
    skipAuth: true,
    next: { tags: ["brands"], revalidate: 300 },
  });

  if (result.success && result.data) {
    return result.data.items || [];
  }
  return [];
});
