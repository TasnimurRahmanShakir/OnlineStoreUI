export const BASE_URL =
  typeof window === "undefined" && process.env.API_INTERNAL_URL
    ? process.env.API_INTERNAL_URL
    : process.env.NEXT_PUBLIC_BASE_URL || "https://api.rabbithome.bd/api";

export const BASE_URL2 =
  process.env.NEXT_PUBLIC_BASE_URL_ROOT || "https://api.rabbithome.bd/";
