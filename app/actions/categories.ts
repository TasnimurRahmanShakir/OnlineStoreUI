"use server";

import { cache } from "react";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  CategoryFormValues,
  Category,
  ApiResponse,
  PaginatedResult,
} from "@/lib/types";
import { api } from "@/lib/api-client";

export interface CategoryOption {
  id: string;
  name: string;
}

export async function getCategoriesAction(page: number = 1, limit: number = 10) {
  return await api.get<PaginatedResult<Category>>("/Category/admin", {
    params: { page, limit },
    cache: "no-store",
  });
}

export async function createCategoryAction(values: CategoryFormValues) {
  const result = await api.post<ApiResponse<Category>>("/Category/add", values);
  if (result.success) {
    revalidatePath("/admin/categories");
    revalidateTag("categories", "max");
  }
  return result;
}

export async function updateCategoryAction(
  id: string,
  values: CategoryFormValues,
  path: string = "/admin/categories",
) {
  const result = await api.put<ApiResponse<Category>>(`/Category/update/${id}`, values);
  if (result.success) {
    revalidatePath(path);
    revalidateTag("categories", "max");
  }
  return result;
}

export async function deleteCategoryAction(id: string) {
  const result = await api.del<boolean>(`/Category/delete/${id}`);
  if (result.success) {
    revalidatePath("/admin/categories");
    revalidateTag("categories", "max");
  }
  return result;
}

export async function getCategoriesForProductAction() {
  const result = await api.get<{ items: CategoryOption[] }>("/Category/CategoryName", {
    skipAuth: true,
    next: { tags: ["categories"], revalidate: 300 },
  });
  if (result.success && result.data) {
    return result.data;
  }
  return { items: [] };
}

export const getAllCategoriesAction = cache(async (isPaged: boolean = false): Promise<Category[]> => {
  const config = isPaged
    ? { params: { page: 1, limit: 10 }, skipAuth: true, next: { tags: ["categories"], revalidate: 300 } }
    : { params: { page: 1, limit: 1000 }, skipAuth: true, next: { tags: ["categories"], revalidate: 300 } };

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await api.get<any>("/Category", config);

  if (result.success && result.data) {
    if (Array.isArray(result.data)) {
      return result.data as Category[];
    }
    return result.data.items || [];
  }
  return [];
});
