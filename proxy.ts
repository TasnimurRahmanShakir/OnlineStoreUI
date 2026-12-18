import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { verifyToken, isTokenExpiring } from "@/lib/auth-edge";
import { BASE_URL } from "@/lib/api-constants";

const protectedRoutes = ["/profile", "/admin"];
const authRoutes = ["/login", "/signup"];

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const token = request.cookies.get("session_token")?.value;
  const refreshToken = request.cookies.get("refresh_token")?.value;
  let user = token ? await verifyToken(token) : null;

  let refreshedAccessToken: string | null = null;
  let refreshedRefreshToken: string | null = null;

  if (refreshToken && (!user || (token && isTokenExpiring(token)))) {
    try {
      const refreshResponse = await fetch(`${BASE_URL}/Auth/refresh-token`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: token || "", refreshToken }),
        signal: AbortSignal.timeout(5000),
      });

      if (refreshResponse.ok) {
        const data = await refreshResponse.json();
        const newAccessToken = data.token || data.accessToken;
        const newRefreshToken = data.refreshToken;

        if (newAccessToken) {
          const verified = await verifyToken(newAccessToken);
          if (verified) {
            user = verified;
            refreshedAccessToken = newAccessToken;
            refreshedRefreshToken = newRefreshToken || refreshToken;
          }
        }
      }
    } catch {
      // Refresh failed; fall through to auth/role checks below
    }
  }

  const applyRefreshedCookies = (res: NextResponse) => {
    if (refreshedAccessToken) {
      res.cookies.set("session_token", refreshedAccessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 30,
      });
    }
    if (refreshedRefreshToken) {
      res.cookies.set("refresh_token", refreshedRefreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });
    }
    return res;
  };

  if (user && authRoutes.includes(pathname)) {
    const role = user.role as string | undefined;
    const target = role === "Admin" || role === "Super Admin" ? "/admin" : "/";
    return applyRefreshedCookies(NextResponse.redirect(new URL(target, request.url)));
  }

  const isProtectedRoute = protectedRoutes.some((route) =>
    pathname.startsWith(route),
  );
  const isAdminRoute = pathname.startsWith("/admin");

  if (isProtectedRoute) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("callbackUrl", pathname);
      const res = NextResponse.redirect(loginUrl);
      res.cookies.delete("session_token");
      res.cookies.delete("refresh_token");
      res.cookies.delete("user_info");
      return res;
    }

    const role = user.role as string | undefined;
    if (isAdminRoute && role !== "Admin" && role !== "Super Admin") {
      return applyRefreshedCookies(NextResponse.redirect(new URL("/", request.url)));
    }
  }

  // Preserve existing request cookies while forwarding refreshed session cookies to Server Components
  if (refreshedAccessToken) {
    const requestHeaders = new Headers(request.headers);
    const merged = request.cookies
      .getAll()
      .filter((c) => c.name !== "session_token" && c.name !== "refresh_token")
      .map((c) => `${c.name}=${c.value}`);
    merged.push(`session_token=${refreshedAccessToken}`);
    if (refreshedRefreshToken) {
      merged.push(`refresh_token=${refreshedRefreshToken}`);
    }
    requestHeaders.set("cookie", merged.join("; "));

    const response = NextResponse.next({ request: { headers: requestHeaders } });
    return applyRefreshedCookies(response);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    {
      source: "/((?!api|_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp|avif|gif|ico)$).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
  ],
};
