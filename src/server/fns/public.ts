import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getDb } from "../db/client.server";
import {
  getCartProducts,
  getPublicPage,
  getPublicProduct,
  getSiteShell,
  listPublicProducts,
} from "../services/catalog.server";
import { getOrderByToken } from "../services/orders.server";

export const productFiltersSchema = z.object({
  category: z.string().max(120).optional(),
  age: z.string().max(120).optional(),
  sort: z.enum(["low", "high"]).optional(),
  tab: z.enum(["new", "sale"]).optional(),
  featured: z.boolean().optional(),
});
export type ProductFiltersInput = z.infer<typeof productFiltersSchema>;

export const qk = {
  shell: ["shell"] as const,
  products: (f: ProductFiltersInput) => ["products", f] as const,
  product: (slug: string) => ["product", slug] as const,
  cart: (ids: number[]) => ["cart", ids] as const,
  order: (token: string) => ["order", token] as const,
  page: (slug: string) => ["page", slug] as const,
};

export const fetchSiteShell = createServerFn({ method: "GET" }).handler(() =>
  getSiteShell(getDb()),
);

export const fetchProducts = createServerFn({ method: "GET" })
  .inputValidator(productFiltersSchema)
  .handler(({ data }) => listPublicProducts(getDb(), data));

export const fetchProduct = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().max(160) }))
  .handler(({ data }) => getPublicProduct(getDb(), data.slug));

export const fetchCartProducts = createServerFn({ method: "GET" })
  .inputValidator(z.object({ ids: z.array(z.number().int().positive()).max(50) }))
  .handler(({ data }) => getCartProducts(getDb(), data.ids));

export const fetchOrder = createServerFn({ method: "GET" })
  .inputValidator(z.object({ token: z.string().max(64) }))
  .handler(({ data }) => getOrderByToken(getDb(), data.token));

export const fetchPage = createServerFn({ method: "GET" })
  .inputValidator(z.object({ slug: z.string().max(120) }))
  .handler(({ data }) => getPublicPage(getDb(), data.slug));
