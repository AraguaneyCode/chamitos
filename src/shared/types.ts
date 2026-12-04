import type { DeliveryFlags } from "./checkout";
import type { ContentMap } from "./content";

export const ORDER_STATUSES = [
  "nuevo",
  "confirmado",
  "pagado",
  "enviado",
  "entregado",
  "cancelado",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const SALES_STATUSES: OrderStatus[] = ["pagado", "enviado", "entregado"];

export type AdminUser = { id: number; email: string; name: string; isOwner: boolean };

export type PublicSettings = {
  storeName: string;
  logoUrl: string | null;
  whatsappNumber: string;
  contactPhone: string;
  contactEmail: string;
  address: string;
  instagramUrl: string;
  instagramHandle: string;
  facebookUrl: string;
  tiktokUrl: string;
};

export type Taxon = {
  id: number;
  name: string;
  slug: string;
  imageUrl: string | null;
  productCount: number;
};

export type PublicDeliveryMethod = DeliveryFlags & {
  id: number;
  name: string;
  description: string;
  costCents: number | null;
};
export type PublicPaymentMethod = { id: number; name: string; instructions: string };
export type PublicReview = { id: number; quote: string; author: string; role: string };

export type SiteShell = {
  settings: PublicSettings;
  content: ContentMap;
  categories: Taxon[];
  ageGroups: Taxon[];
  reviews: PublicReview[];
  deliveryMethods: PublicDeliveryMethod[];
  paymentMethods: PublicPaymentMethod[];
};

export type PublicSize = { label: string; soldOut: boolean };

export type PublicProduct = {
  id: number;
  slug: string;
  name: string;
  priceCents: number;
  compareAtCents: number | null;
  imageUrl: string | null;
  category: { name: string; slug: string };
  ageGroup: { name: string; slug: string };
  isNew: boolean;
  soldOut: boolean;
  /** First available size, used by the quick add-to-cart button. */
  defaultSize: string | null;
};

export type PublicProductDetail = PublicProduct & {
  description: string;
  images: { url: string; alt: string }[];
  sizes: PublicSize[];
};

export type PublicPage = {
  slug: string;
  title: string;
  body: string;
  imageUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
};

export type OrderSummaryPublic = {
  number: number;
  createdAt: string;
  items: { name: string; size: string; qty: number; lineTotalCents: number }[];
  subtotalCents: number;
  shippingCents: number | null;
  totalCents: number;
  deliveryName: string;
  paymentName: string;
  paymentInstructions: string;
};

export type AdminOrderListItem = {
  number: number;
  status: OrderStatus;
  customerName: string;
  customerPhone: string;
  totalCents: number;
  itemCount: number;
  createdAt: string;
};

export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export type OrderEventView = {
  id: number;
  type: "status" | "shipping" | "items" | "note";
  data: { [key: string]: Json };
  adminName: string | null;
  at: string;
};

export type AdminOrderDetail = AdminOrderListItem & {
  idNumber: string | null;
  state: string | null;
  city: string | null;
  address: string | null;
  reference: string | null;
  agencyOffice: string | null;
  deliveryMethodName: string;
  paymentMethodName: string;
  customerNote: string | null;
  internalNote: string | null;
  subtotalCents: number;
  shippingCents: number | null;
  whatsappText: string;
  items: {
    id: number;
    productId: number | null;
    name: string;
    size: string;
    unitPriceCents: number;
    qty: number;
    lineTotalCents: number;
  }[];
  events: OrderEventView[];
};

export type AdminProduct = {
  id: number;
  slug: string;
  name: string;
  description: string;
  priceCents: number;
  compareAtCents: number | null;
  categoryId: number;
  ageGroupId: number;
  isActive: boolean;
  isFeatured: boolean;
  isNew: boolean;
  sortOrder: number;
  archivedAt: string | null;
  images: { url: string; key: string | null; alt: string }[];
  sizes: PublicSize[];
  categoryName: string;
  soldOut: boolean;
};

export type LineProblem = {
  productId: number;
  size: string;
  reason: "gone" | "sold_out" | "price_changed";
};

export type CreateOrderResult =
  | { ok: true; number: number; token: string; whatsappUrl: string }
  | { ok: false; code: "RATE_LIMITED" | "STORE_NOT_CONFIGURED" }
  | { ok: false; code: "INVALID"; fields?: import("./checkout").CheckoutField[] }
  | { ok: false; code: "LINES_CHANGED"; lines: LineProblem[]; shippingChanged?: true };
