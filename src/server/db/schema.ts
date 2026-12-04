import { relations } from "drizzle-orm";
import {
  boolean,
  char,
  datetime,
  index,
  int,
  json,
  mysqlEnum,
  mysqlTable,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";

const timestamps = {
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at")
    .notNull()
    .defaultNow()
    .onUpdateNow(),
};
const id = () => int("id", { unsigned: true }).autoincrement().primaryKey();
const fk = (name: string) => int(name, { unsigned: true });
const cents = (name: string) => int(name, { unsigned: true });

export const ORDER_STATUSES = ["nuevo", "confirmado", "pagado", "enviado", "entregado", "cancelado"] as const;

// ── Admin ────────────────────────────────────────────────────────────────
export const adminUsers = mysqlTable("admin_users", {
  id: id(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  passwordHash: varchar("password_hash", { length: 100 }).notNull(),
  isOwner: boolean("is_owner").notNull().default(false),
  active: boolean("active").notNull().default(true),
  lastLoginAt: datetime("last_login_at"),
  ...timestamps,
});

export const adminSessions = mysqlTable(
  "admin_sessions",
  {
    id: id(),
    tokenHash: char("token_hash", { length: 64 }).notNull().unique(),
    adminUserId: fk("admin_user_id")
      .notNull()
      .references(() => adminUsers.id, { onDelete: "cascade" }),
    expiresAt: datetime("expires_at").notNull(),
    userAgent: varchar("user_agent", { length: 255 }),
    ...timestamps,
  },
  (t) => [index("admin_sessions_user_idx").on(t.adminUserId)],
);

export const rateLimits = mysqlTable("rate_limits", {
  key: varchar("key", { length: 191 }).primaryKey(),
  windowStart: datetime("window_start").notNull(),
  count: int("count", { unsigned: true }).notNull(),
});

// ── Store configuration & content ───────────────────────────────────────
export const settings = mysqlTable("settings", {
  id: int("id", { unsigned: true }).primaryKey(), // always 1
  storeName: varchar("store_name", { length: 120 }).notNull(),
  logoUrl: varchar("logo_url", { length: 500 }),
  whatsappNumber: varchar("whatsapp_number", { length: 20 }).notNull().default(""),
  contactPhone: varchar("contact_phone", { length: 40 }).notNull().default(""),
  contactEmail: varchar("contact_email", { length: 255 }).notNull().default(""),
  address: varchar("address", { length: 255 }).notNull().default(""),
  instagramUrl: varchar("instagram_url", { length: 500 }).notNull().default(""),
  instagramHandle: varchar("instagram_handle", { length: 80 }).notNull().default(""),
  facebookUrl: varchar("facebook_url", { length: 500 }).notNull().default(""),
  tiktokUrl: varchar("tiktok_url", { length: 500 }).notNull().default(""),
  orderMessageIntro: varchar("order_message_intro", { length: 500 }).notNull().default(""),
  ...timestamps,
});

export const content = mysqlTable("content", {
  key: varchar("key", { length: 64 }).primaryKey(),
  value: json("value").notNull(),
  ...timestamps,
});

export const pages = mysqlTable("pages", {
  id: id(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  title: varchar("title", { length: 200 }).notNull(),
  body: text("body").notNull(),
  imageUrl: varchar("image_url", { length: 500 }),
  visible: boolean("visible").notNull().default(true),
  seoTitle: varchar("seo_title", { length: 200 }),
  seoDescription: varchar("seo_description", { length: 300 }),
  ...timestamps,
});

export const reviews = mysqlTable("reviews", {
  id: id(),
  quote: text("quote").notNull(),
  author: varchar("author", { length: 120 }).notNull(),
  role: varchar("role", { length: 120 }).notNull().default(""),
  active: boolean("active").notNull().default(true),
  sortOrder: int("sort_order").notNull().default(0),
  ...timestamps,
});

export const subscribers = mysqlTable("subscribers", {
  id: id(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  ...timestamps,
});

// ── Catalog ─────────────────────────────────────────────────────────────
export const categories = mysqlTable("categories", {
  id: id(),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  imageUrl: varchar("image_url", { length: 500 }),
  imageKey: varchar("image_key", { length: 300 }),
  sortOrder: int("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  ...timestamps,
});

export const ageGroups = mysqlTable("age_groups", {
  id: id(),
  name: varchar("name", { length: 120 }).notNull(),
  slug: varchar("slug", { length: 120 }).notNull().unique(),
  imageUrl: varchar("image_url", { length: 500 }),
  imageKey: varchar("image_key", { length: 300 }),
  sortOrder: int("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  ...timestamps,
});

export const products = mysqlTable(
  "products",
  {
    id: id(),
    slug: varchar("slug", { length: 160 }).notNull().unique(),
    name: varchar("name", { length: 160 }).notNull(),
    description: text("description").notNull(),
    priceCents: cents("price_cents").notNull(),
    compareAtCents: cents("compare_at_cents"),
    categoryId: fk("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    ageGroupId: fk("age_group_id")
      .notNull()
      .references(() => ageGroups.id, { onDelete: "restrict" }),
    isActive: boolean("is_active").notNull().default(true),
    isFeatured: boolean("is_featured").notNull().default(false),
    isNew: boolean("is_new").notNull().default(false),
    sortOrder: int("sort_order").notNull().default(0),
    archivedAt: datetime("archived_at"),
    ...timestamps,
  },
  (t) => [index("products_category_idx").on(t.categoryId), index("products_age_idx").on(t.ageGroupId)],
);

export const productImages = mysqlTable("product_images", {
  id: id(),
  productId: fk("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  url: varchar("url", { length: 500 }).notNull(),
  storageKey: varchar("storage_key", { length: 300 }),
  alt: varchar("alt", { length: 200 }).notNull().default(""),
  sortOrder: int("sort_order").notNull().default(0),
});

export const productSizes = mysqlTable("product_sizes", {
  id: id(),
  productId: fk("product_id")
    .notNull()
    .references(() => products.id, { onDelete: "cascade" }),
  label: varchar("label", { length: 40 }).notNull(),
  soldOut: boolean("sold_out").notNull().default(false),
  sortOrder: int("sort_order").notNull().default(0),
});

// ── Checkout configuration ──────────────────────────────────────────────
export const deliveryMethods = mysqlTable("delivery_methods", {
  id: id(),
  name: varchar("name", { length: 120 }).notNull(),
  description: varchar("description", { length: 500 }).notNull().default(""),
  costCents: cents("cost_cents"), // null = "a convenir"
  asksLocation: boolean("asks_location").notNull().default(false),
  asksAddress: boolean("asks_address").notNull().default(false),
  asksIdNumber: boolean("asks_id_number").notNull().default(false),
  asksAgencyOffice: boolean("asks_agency_office").notNull().default(false),
  active: boolean("active").notNull().default(true),
  sortOrder: int("sort_order").notNull().default(0),
  ...timestamps,
});

export const paymentMethods = mysqlTable("payment_methods", {
  id: id(),
  name: varchar("name", { length: 120 }).notNull(),
  instructions: text("instructions").notNull(),
  active: boolean("active").notNull().default(true),
  sortOrder: int("sort_order").notNull().default(0),
  ...timestamps,
});

// ── Orders ──────────────────────────────────────────────────────────────
// `id` is the public order number; AUTO_INCREMENT starts at 1001 (custom migration).
export const orders = mysqlTable(
  "orders",
  {
    id: id(),
    publicToken: char("public_token", { length: 32 }).notNull().unique(),
    status: mysqlEnum("status", ORDER_STATUSES).notNull().default("nuevo"),
    customerName: varchar("customer_name", { length: 160 }).notNull(),
    customerPhone: varchar("customer_phone", { length: 40 }).notNull(),
    idNumber: varchar("id_number", { length: 20 }),
    state: varchar("state", { length: 80 }),
    city: varchar("city", { length: 80 }),
    address: varchar("address", { length: 300 }),
    reference: varchar("reference", { length: 300 }),
    agencyOffice: varchar("agency_office", { length: 200 }),
    deliveryMethodId: fk("delivery_method_id")
      .notNull()
      .references(() => deliveryMethods.id, { onDelete: "restrict" }),
    deliveryMethodName: varchar("delivery_method_name", { length: 120 }).notNull(),
    paymentMethodId: fk("payment_method_id")
      .notNull()
      .references(() => paymentMethods.id, { onDelete: "restrict" }),
    paymentMethodName: varchar("payment_method_name", { length: 120 }).notNull(),
    customerNote: varchar("customer_note", { length: 1000 }),
    subtotalCents: cents("subtotal_cents").notNull(),
    shippingCents: cents("shipping_cents"), // null = "a convenir"
    totalCents: cents("total_cents").notNull(),
    internalNote: text("internal_note"),
    whatsappText: text("whatsapp_text").notNull(),
    ...timestamps,
  },
  (t) => [index("orders_status_idx").on(t.status), index("orders_created_idx").on(t.createdAt)],
);

export const orderItems = mysqlTable("order_items", {
  id: id(),
  orderId: fk("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  productId: fk("product_id").references(() => products.id, { onDelete: "set null" }),
  productName: varchar("product_name", { length: 160 }).notNull(),
  sizeLabel: varchar("size_label", { length: 40 }).notNull(),
  unitPriceCents: cents("unit_price_cents").notNull(),
  qty: int("qty", { unsigned: true }).notNull(),
  lineTotalCents: cents("line_total_cents").notNull(),
});

export const orderEvents = mysqlTable("order_events", {
  id: id(),
  orderId: fk("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  type: mysqlEnum("type", ["status", "shipping", "items", "note"]).notNull(),
  data: json("data").notNull(),
  adminUserId: fk("admin_user_id").references(() => adminUsers.id, { onDelete: "set null" }),
  at: timestamp("at").notNull().defaultNow(),
});

// ── Relations (for relational queries) ──────────────────────────────────
export const productsRelations = relations(products, ({ many, one }) => ({
  images: many(productImages),
  sizes: many(productSizes),
  category: one(categories, { fields: [products.categoryId], references: [categories.id] }),
  ageGroup: one(ageGroups, { fields: [products.ageGroupId], references: [ageGroups.id] }),
}));
export const productImagesRelations = relations(productImages, ({ one }) => ({
  product: one(products, { fields: [productImages.productId], references: [products.id] }),
}));
export const productSizesRelations = relations(productSizes, ({ one }) => ({
  product: one(products, { fields: [productSizes.productId], references: [products.id] }),
}));
export const ordersRelations = relations(orders, ({ many }) => ({
  items: many(orderItems),
  events: many(orderEvents),
}));
export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
}));
export const orderEventsRelations = relations(orderEvents, ({ one }) => ({
  order: one(orders, { fields: [orderEvents.orderId], references: [orders.id] }),
}));
