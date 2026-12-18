import { z } from "zod";

export type NewArrivals = {
  Id: string;
  Name: string;
  Slug: string;
  Brand: string;
  BaseImage: string;
  PriceSummary: string;
  SalePrice: number;
  OriginalPrice: number;
  Rating: number;
  ReviewCount: number;
  SoldCount: number;
  TotalStock: number;
  Badges: string[];
  id?: string;
  name?: string;
  slug?: string;
  brand?: string;
  baseImage?: string;
  priceSummary?: string;
  salePrice?: number;
  originalPrice?: number;
  rating?: number;
  reviewCount?: number;
  totalStock?: number;
  badges?: string[];
};

export type Category = {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string;
  parentName?: string | null;
  parentId?: string;
  createdAt?: string;
  productCount?: number;
};

export type Brand = {
  id: string;
  name: string;
  productCount?: number;
};

export type ProductOptionValue = {
  id: string;
  value: string;
  metaJson?: string | null;
  sortOrder: number;
  images: string[];
};

export type ProductOption = {
  id: string;
  name: string;
  displayType: "swatch" | "pill" | "dropdown";
  isVisualDriver: boolean;
  sortOrder: number;
  values: ProductOptionValue[];
};

export type Variant = {
  id: string;
  sku: string;
  variantSignature: string;
  priceOverride?: number | null;
  effectivePrice: number;
  stockQuantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  lowStockThreshold: number;
  isActive: boolean;
  options: Record<string, string>;
  optionValueIds: string[];
  image?: string | null;
  images: string[];
};

export type Review = {
  id: string;
  Name: string;
  rating: number;
  comment: string;
  datePosted?: string;
};

export type Product = {
  id: string;
  name: string;
  slug: string;
  brand: string;
  description: string;
  sizeGuideHtml?: string | null;
  categoryName: string;

  originalPrice: number;
  salePrice: number;
  discountLabel?: string | null;
  isOnSale: boolean;

  hasVariants: boolean;
  totalStock: number;
  skus?: string[];

  images: string[];
  defaultImages?: string[];
  baseImage?: string;

  options: ProductOption[];
  variants: Variant[];
  reviews: Review[];

  averageRating?: number;
  reviewCount?: number;

  priceSummary?: string;
  soldCount?: number;
  badges?: string[];

  deliveryChargeInsideDhaka?: number;
  deliveryChargeOutsideDhaka?: number;
};

export const categorySchema = z.object({
  name: z.string().min(1, "Name is required"),
  slug: z.string().min(1, "Slug is required"),
  imageUrl: z.string().optional(),
  parentId: z.string().optional(),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

export type ApiResponse<T> = {
  message: string;
  items: T;
};

export type PaginatedResult<T> = {
  items: T[];
  totalItems: number;
  currentPage: number;
  pageSize: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type CartItem = {
  productId: string;
  variantId?: string;
  name: string;
  price: number;
  quantity: number;
  image?: string;
  optionLabel?: string; // e.g. "Matte Black / XL"
  color?: string;
  size?: string;
  productSlug: string;
  deliveryChargeInsideDhaka?: number;
  deliveryChargeOutsideDhaka?: number;
};

export type CartState = {
  items: CartItem[];
  isOpen: boolean;
  addItem: (item: CartItem, userId?: string) => Promise<boolean>;
  removeItem: (productId: string, userId?: string, variantId?: string) => void;
  updateQuantity: (
    productId: string,
    quantity: number,
    userId?: string,
    variantId?: string,
  ) => Promise<void>;
  clearCart: (userId?: string) => void;
  toggleCart: () => void;
  syncCart: (userId: string) => Promise<void>;
};

export type AuthResponse = {
  id: string;
  token: string;
  refreshToken: string;
  fullName: string;
  email: string;
  role: string;
};

export type UserProfile = {
  id: string;
  fullName: string;
  email: string;
  phoneNumber?: string;
  addresses?: Address[];
};

export type Address = {
  id: string;
  district?: string;
  thana?: string;
  addressLine: string;
  label: "Home" | "Office";
  isDefault: boolean;
};

export type OrderSummary = {
  id: string;
  orderNumber: string;
  date: string;
  customerName: string;
  total: number;
  status: string;
  canEdit?: boolean;
  assignedAdminName?: string;
};

export type OrderItem = {
  productId: string;
  variantId?: string;
  productName: string;
  variantLabel?: string;
  sku?: string;
  quantity: number;
  price: number;
  subTotal: number;
  image?: string;
};

export type OrderDetails = {
  id: string;
  orderNumber: string;
  orderDate: string;
  orderStatus: string;
  subTotal: number;
  shippingFee: number;
  totalAmount: number;
  deliveryZone: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingDistrict: string;
  shippingThana: string;
  shippingAddress: string;
  shippingLabel: string;
  paymentMethod: string;
  assignedAdminId?: string;
  assignedAdminName?: string;
  canEdit?: boolean;
  items: OrderItem[];
};

export type PublicStoreSettings = {
  storeName: string;
  supportPhone?: string | null;
  currencyCode: string;
  defaultDeliveryInsideDhaka: number;
  defaultDeliveryOutsideDhaka: number;
  enableFacebookPixel: boolean;
  facebookPixelId?: string | null;
};

export type AdminStoreSettings = PublicStoreSettings & {
  enableTelegramAlerts: boolean;
  hasTelegramBotToken: boolean;
  telegramBotTokenMasked?: string | null;
  telegramAdminGroupId?: string | null;
  enableFacebookCapi: boolean;
  hasFacebookCapiToken: boolean;
  facebookCapiTokenMasked?: string | null;
  facebookTestEventCode?: string | null;
};
