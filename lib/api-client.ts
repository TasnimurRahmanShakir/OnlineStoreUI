import { BASE_URL } from "./api-constants";
import { getSession } from "./session";

if (process.env.NODE_ENV === "development") {
  process.env.NODE_TLS_REJECT_UNAUTHORIZED = "0";
}

type ApiOptions = {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  params?: Record<string, unknown>;
  cache?: RequestCache;
  next?: NextFetchRequestConfig;
  skipAuth?: boolean;
};

export const apiCall = async <T = unknown>(
  endpoint: string,
  {
    method = "GET",
    body,
    headers = {},
    params,
    cache,
    next,
    skipAuth = false,
  }: ApiOptions = {},
) => {
  let url = `${BASE_URL}${endpoint}`;

  if (params) {
    const searchParams = new URLSearchParams();
    Object.keys(params).forEach((key) => {
      const value = params[key];
      if (Array.isArray(value)) {
        value.forEach((val) => searchParams.append(key, String(val)));
      } else if (value !== undefined && value !== null) {
        searchParams.append(key, String(value));
      }
    });
    const queryString = searchParams.toString();
    if (queryString) {
      url += `?${queryString}`;
    }
  }

  const config: RequestInit & { next?: NextFetchRequestConfig } = {
    method,
    headers: { ...headers },
    signal: AbortSignal.timeout(10000),
  };

  if (next) {
    config.next = next;
  } else if (cache) {
    config.cache = cache;
  } else if (method !== "GET") {
    config.cache = "no-store";
  }

  if (!skipAuth && !next) {
    try {
      const session = await getSession();
      if (session?.token) {
        config.headers = {
          ...config.headers,
          Authorization: `Bearer ${session.token}`,
        };
      }
    } catch {
      // Public/build context without request cookies
    }
  }

  if (body instanceof FormData) {
    config.body = body;
  } else {
    config.headers = {
      ...config.headers,
      "Content-Type": "application/json",
    };
    if (body !== undefined) {
      config.body = JSON.stringify(body);
    }
  }

  try {
    const response = await fetch(url, config);

    if (!response.ok) {
      const contentType = response.headers.get("content-type");
      let errorMessage = "Unable to fetch data";

      if (contentType && contentType.includes("application/json")) {
        const errorData = await response.json();
        errorMessage =
          errorData.message ||
          errorData.error ||
          errorData.detail ||
          errorData.title ||
          JSON.stringify(errorData);
      } else {
        const text = await response.text();
        if (text && !text.trim().startsWith("<")) {
          errorMessage = text;
        } else if (response.status >= 500) {
          errorMessage = "A server error occurred.";
        }
      }

      if (response.status === 401 && errorMessage === "Unable to fetch data") {
        errorMessage = "Unauthorized: Please login again.";
      }
      if (response.status === 403 && errorMessage === "Unable to fetch data") {
        errorMessage = "You do not have permission to perform this action.";
      }

      return { error: errorMessage, success: false as const };
    }

    if (response.status === 204) {
      return { success: true as const, data: undefined as unknown as T };
    }

    const text = await response.text();
    const data = text ? JSON.parse(text) : undefined;
    return { success: true as const, data: data as T };
  } catch (error: unknown) {
    return {
      success: false as const,
      error: error instanceof Error ? error.message : "Network error",
    };
  }
};

export const api = {
  get: <T = unknown>(endpoint: string, options: Omit<ApiOptions, "method" | "body"> = {}) =>
    apiCall<T>(endpoint, { method: "GET", ...options }),

  post: <T = unknown>(endpoint: string, body: unknown, options: Omit<ApiOptions, "method" | "body"> = {}) =>
    apiCall<T>(endpoint, { method: "POST", body, ...options }),

  put: <T = unknown>(endpoint: string, body: unknown, options: Omit<ApiOptions, "method" | "body"> = {}) =>
    apiCall<T>(endpoint, { method: "PUT", body, ...options }),

  del: <T = unknown>(endpoint: string, options: Omit<ApiOptions, "method" | "body"> = {}) =>
    apiCall<T>(endpoint, { method: "DELETE", ...options }),

  patch: <T = unknown>(endpoint: string, body: unknown, options: Omit<ApiOptions, "method" | "body"> = {}) =>
    apiCall<T>(endpoint, { method: "PATCH", body, ...options }),
};
