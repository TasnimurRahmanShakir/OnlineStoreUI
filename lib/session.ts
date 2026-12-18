import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { AuthResponse } from "./types";
import { verifyToken } from "./auth-edge";

export type UserSession = {
  id: string;
  token: string;
  refreshToken: string;
  fullName: string;
  email: string;
  role: string;
};

const cookieBase = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

export async function createSession(authResponse: AuthResponse) {
  const userData = {
    id: authResponse.id,
    fullName: authResponse.fullName,
    email: authResponse.email,
    role: authResponse.role,
  };

  const cookieStore = await cookies();

  cookieStore.set("session_token", authResponse.token, {
    ...cookieBase,
    maxAge: 60 * 30,
  });

  cookieStore.set("refresh_token", authResponse.refreshToken, {
    ...cookieBase,
    maxAge: 60 * 60 * 24 * 7,
  });

  cookieStore.set("user_info", JSON.stringify(userData), {
    ...cookieBase,
    maxAge: 60 * 60 * 24 * 7,
  });
}

export const getSession = cache(async (): Promise<UserSession | null> => {
  const cookieStore = await cookies();
  const token = cookieStore.get("session_token")?.value;
  const refreshToken = cookieStore.get("refresh_token")?.value;
  const userInfoStr = cookieStore.get("user_info")?.value;

  if (!token || !refreshToken) return null;

  const claims = await verifyToken(token);
  if (!claims) return null;

  try {
    const user = userInfoStr ? JSON.parse(userInfoStr) : {};
    return {
      token,
      refreshToken,
      id: (claims.id as string) || (claims.nameid as string) || user.id || "",
      fullName: (claims.unique_name as string) || user.fullName || "",
      email: (claims.email as string) || user.email || "",
      role: (claims.role as string) || user.role || "Customer",
    };
  } catch {
    return null;
  }
});

export async function deleteSession() {
  const cookieStore = await cookies();
  cookieStore.delete("session_token");
  cookieStore.delete("refresh_token");
  cookieStore.delete("user_info");
}
