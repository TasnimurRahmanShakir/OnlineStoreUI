"use client";

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
  }
}

function fbqSafe(...args: unknown[]) {
  if (typeof window !== "undefined" && typeof window.fbq === "function") {
    window.fbq(...args);
  }
}

export function trackViewContent(params: {
  id: string;
  name: string;
  price: number;
  currency?: string;
}) {
  fbqSafe("track", "ViewContent", {
    content_ids: [params.id],
    content_name: params.name,
    content_type: "product",
    value: params.price,
    currency: params.currency || "BDT",
  });
}

export function trackAddToCart(params: {
  id: string;
  name: string;
  price: number;
  quantity: number;
  currency?: string;
}) {
  fbqSafe("track", "AddToCart", {
    content_ids: [params.id],
    content_name: params.name,
    content_type: "product",
    value: params.price * params.quantity,
    currency: params.currency || "BDT",
  });
}

export function trackInitiateCheckout(params: {
  value: number;
  numItems: number;
  contentIds: string[];
  currency?: string;
}) {
  fbqSafe("track", "InitiateCheckout", {
    content_ids: params.contentIds,
    content_type: "product",
    num_items: params.numItems,
    value: params.value,
    currency: params.currency || "BDT",
  });
}

export function trackPurchase(params: {
  orderNumber: string;
  value: number;
  contentIds: string[];
  currency?: string;
}) {
  fbqSafe(
    "track",
    "Purchase",
    {
      content_ids: params.contentIds,
      content_type: "product",
      value: params.value,
      currency: params.currency || "BDT",
    },
    { eventID: params.orderNumber },
  );
}
