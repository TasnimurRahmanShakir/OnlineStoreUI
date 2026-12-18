"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { api } from "@/lib/api-client";
import { PaginatedResult, Product, NewArrivals } from "@/lib/types";

export async function createProductAction(formData: FormData) {
  const result = await api.post("/Product/add", formData);
  if (result.success) {
    revalidatePath("/admin/products");
    revalidateTag("products", "max");
    revalidateTag("brands", "max");
  }
  return result;
}

export async function updateProductAction(formData: FormData) {
  const id = formData.get("id");
  const result = await api.put(`/Product/update/${id}`, formData);
  if (result.success) {
    revalidatePath("/admin/products");
    revalidatePath(`/product/${id}`);
    revalidateTag("products", "max");
    revalidateTag("brands", "max");
  }
  return result;
}

export async function getProductAction(page: number = 1, limit: number = 10) {
  return await api.get<PaginatedResult<Product>>("/Product", {
    params: { page, limit },
    cache: "no-store",
  });
}

export async function deleteProductAction(id: string) {
  const result = await api.del(`/Product/delete/${id}`);
  if (result.success) {
    revalidatePath("/admin/products");
    revalidateTag("products", "max");
    revalidateTag("brands", "max");
  }
  return result;
}

export async function deleteVariantAction(id: string) {
  const result = await api.del(`/Variant/delete/${id}`);
  if (result.success) {
    revalidateTag("products", "max");
  }
  return result;
}

export async function adjustVariantStockAction(
  variantId: string,
  delta: number,
  movementType: string = "ManualAdjust",
  note?: string,
) {
  const result = await api.post(`/Variant/${variantId}/adjust-stock`, {
    delta,
    movementType,
    note,
  });
  if (result.success) {
    revalidateTag("products", "max");
  }
  return result;
}

export async function bulkAdjustStockAction(
  items: { variantId: string; delta: number; note?: string }[],
  movementType: string = "Restock",
) {
  const result = await api.post("/Variant/bulk-stock", {
    items,
    movementType,
  });
  if (result.success) {
    revalidateTag("products", "max");
  }
  return result;
}

export async function getInventoryLogsAction(productId: string) {
  return await api.get(`/Product/${productId}/inventory-logs`, { cache: "no-store" });
}

export async function getProductByIdAction(idOrSlug: string) {
  return await api.get<Product>(`/Product/details/${idOrSlug}`, {
    skipAuth: true,
    next: { tags: ["products"], revalidate: 60 },
  });
}

export async function getNewArrivalsAction() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await api.get<any[]>("/Product/new-arrivals", {
    skipAuth: true,
    next: { tags: ["products"], revalidate: 60 },
  });
  if (result.success && result.data) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return result.data.map((item: any) => ({
      ...item,
      id: item.Id || item.id,
      name: item.Name || item.name,
      slug: item.Slug || item.slug,
      brand: item.Brand || item.brand,
      baseImage: item.BaseImage || item.baseImage,
      priceSummary: item.PriceSummary || item.priceSummary,
      salePrice: item.SalePrice || item.salePrice,
      originalPrice: item.OriginalPrice || item.originalPrice,
      rating: item.Rating || item.rating,
      reviewCount: item.ReviewCount || item.reviewCount,
      soldCount: item.SoldCount || item.soldCount,
      totalStock: item.TotalStock ?? item.totalStock ?? 0,
      badges: item.Badges || item.badges,
    })) as NewArrivals[];
  }
  return [];
}

export async function getStoreProductsAction(params: {
  page?: number;
  limit?: number;
  search?: string;
  categoryId?: string | string[];
  brand?: string | string[];
  minPrice?: number;
  maxPrice?: number;
  sort?: string;
}) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const queryParams: any = {
    PageNumber: params.page || 1,
    PageSize: params.limit || 24,
    Sort: params.sort || "newest",
  };

  if (params.search) queryParams.Search = params.search;
  if (params.minPrice) queryParams.MinPrice = params.minPrice;
  if (params.maxPrice) queryParams.MaxPrice = params.maxPrice;
  if (params.categoryId) queryParams.CategoryIds = params.categoryId;
  if (params.brand) queryParams.Brands = params.brand;

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const result = await api.get<any>("/Product/store", {
    params: queryParams,
    skipAuth: true,
    next: { tags: ["products"], revalidate: 60 },
  });

  if (result.success && result.data && result.data.items) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    result.data.items = result.data.items.map((item: any) => ({
      ...item,
      id: item.Id || item.id,
      name: item.Name || item.name,
      slug: item.Slug || item.slug,
      brand: item.Brand || item.brand,
      baseImage: item.BaseImage || item.baseImage,
      priceSummary: item.PriceSummary || item.priceSummary,
      salePrice: item.SalePrice || item.salePrice,
      originalPrice: item.OriginalPrice || item.originalPrice,
      rating: item.Rating || item.rating,
      reviewCount: item.ReviewCount || item.reviewCount,
      soldCount: item.SoldCount || item.soldCount,
      totalStock: item.TotalStock ?? item.totalStock ?? 0,
      badges: item.Badges || item.badges,
    }));
  }

  return result;
}

export async function checkStockAction(
  productId: string,
  variantId: string | undefined,
  quantity: number,
) {
  try {
    const res = await api.get<{
      available: boolean;
      availableQuantity: number;
      effectivePrice: number;
    }>(`/Product/${productId}/stock`, {
      params: variantId ? { variantId } : undefined,
      cache: "no-store",
      skipAuth: true,
    });

    if (!res.success || !res.data) {
      return { success: false, available: false, message: "Product not found" };
    }

    if (quantity > res.data.availableQuantity) {
      return {
        success: true,
        available: false,
        message: `Only ${res.data.availableQuantity} items available in stock`,
      };
    }

    return { success: true, available: true };
  } catch {
    return {
      success: false,
      available: false,
      message: "Failed to verify stock",
    };
  }
}
