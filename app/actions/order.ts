"use server";

import { revalidatePath } from "next/cache";
import { api } from "@/lib/api-client";
import { PaginatedResult, OrderSummary, OrderDetails } from "@/lib/types";

export async function createOrderAction(data: unknown) {
  return await api.post<{ orderId: string; orderNumber: string; totalAmount: number }>(
    "/Order/checkout",
    data,
  );
}

export async function getAllOrdersAction(page: number = 1, limit: number = 10) {
  return await api.get<PaginatedResult<OrderSummary>>(
    `/Order/all?page=${page}&limit=${limit}`,
    { cache: "no-store" },
  );
}

export async function getOrderByIdAction(id: string) {
  return await api.get<OrderDetails>(`/Order/details/${id}`, { cache: "no-store" });
}

export async function getMyOrdersAction() {
  return await api.get<OrderSummary[]>("/Order/my-orders", { cache: "no-store" });
}

export async function getDashboardStatsAction() {
  return await api.get<{
    totalOrders: number;
    pendingOrders: number;
    todayOrders: number;
    totalRevenue: number;
    lowStockCount: number;
  }>("/Order/dashboard-stats", { cache: "no-store" });
}

export async function updateOrderStatusAction(id: string, status: string) {
  const result = await api.patch(`/Order/${id}/status`, { Status: status });
  revalidatePath("/admin/orders");
  revalidatePath(`/admin/orders/${id}`);
  return result;
}

export async function deleteOrderAction(id: string) {
  const result = await api.del(`/Order/delete/${id}`);
  revalidatePath("/admin/orders");
  return result;
}
