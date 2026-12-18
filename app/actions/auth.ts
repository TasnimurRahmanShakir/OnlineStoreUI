"use server";

import { api } from "@/lib/api-client";
import { createSession, deleteSession, getSession } from "@/lib/session";
import { AuthResponse } from "@/lib/types";
import { redirect } from "next/navigation";

export async function registerAction(data: unknown) {
  return await api.post<AuthResponse>("/Auth/register", data, { skipAuth: true });
}

export async function loginAction(data: unknown) {
  const result = await api.post<AuthResponse>("/Auth/login", data, { skipAuth: true });

  if (result.success && result.data) {
    try {
      await createSession(result.data);
    } catch {
      return {
        success: false,
        error: "Connection to server failed. Please try again.",
      };
    }
  }

  return result;
}

export async function logoutAction() {
  try {
    const session = await getSession();
    if (session?.refreshToken) {
      await api.post("/Auth/logout", { refreshToken: session.refreshToken }, { skipAuth: true });
    }
  } catch {
    // proceed to clear local cookies even if backend call fails
  }
  await deleteSession();
  redirect("/");
}

export async function refreshToken(token: string, refreshTokenValue: string) {
  const result = await api.post<AuthResponse>(
    "/Auth/refresh-token",
    { token, refreshToken: refreshTokenValue },
    { skipAuth: true },
  );

  if (result.success && result.data) {
    return result.data;
  }

  return null;
}
