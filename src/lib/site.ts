import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";

import {
  fetchCartProducts,
  fetchOrder,
  fetchPage,
  fetchProduct,
  fetchProducts,
  fetchSiteShell,
  qk,
  type ProductFiltersInput,
} from "@/server/fns/public";
import type { SiteShell } from "@/shared/types";

export const shellQuery = queryOptions({ queryKey: qk.shell, queryFn: () => fetchSiteShell() });
export const productsQuery = (f: ProductFiltersInput) =>
  queryOptions({ queryKey: qk.products(f), queryFn: () => fetchProducts({ data: f }) });
export const productQuery = (slug: string) =>
  queryOptions({ queryKey: qk.product(slug), queryFn: () => fetchProduct({ data: { slug } }) });
export const cartProductsQuery = (ids: number[]) =>
  queryOptions({
    queryKey: qk.cart(ids),
    queryFn: () => fetchCartProducts({ data: { ids } }),
    staleTime: 0,
  });
export const orderQuery = (token: string) =>
  queryOptions({ queryKey: qk.order(token), queryFn: () => fetchOrder({ data: { token } }) });
export const pageQuery = (slug: string) =>
  queryOptions({ queryKey: qk.page(slug), queryFn: () => fetchPage({ data: { slug } }) });

/** Store settings + CMS content + taxonomies, loaded by the _site layout. */
export function useSiteShell(): SiteShell {
  return useSuspenseQuery(shellQuery).data;
}

/** Standard <head> meta for a public page. */
export function pageMeta(
  title: string,
  description: string,
  type: "website" | "product" = "website",
) {
  return [
    { title },
    { name: "description", content: description },
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:type", content: type },
    { name: "twitter:card", content: "summary_large_image" },
  ];
}

/** sessionStorage key holding the WhatsApp hand-off URL for an order (never sent to the server). */
export const waSessionKey = (token: string) => `kidloo-wa-${token}`;
