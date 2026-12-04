import { useQuery } from "@tanstack/react-query";

import type { PublicProductDetail } from "@/shared/types";
import { useCart, type CartLine } from "./cart";
import { cartProductsQuery } from "./site";

export type CartViewLine = CartLine & {
  product: PublicProductDetail | null;
  /** Why the line can't be bought right now. */
  problem: "gone" | "sold_out" | null;
  lineTotalCents: number;
};

/** Cart lines joined with fresh product data; unavailable lines are flagged and excluded from totals. */
export function useCartView() {
  const cart = useCart();
  const ids = [...new Set(cart.lines.map((l) => l.productId))].sort((a, b) => a - b);
  const q = useQuery({ ...cartProductsQuery(ids), enabled: ids.length > 0 });
  const byId = new Map((q.data ?? []).map((p) => [p.id, p]));
  const lines: CartViewLine[] = cart.lines.map((l) => {
    const product = byId.get(l.productId) ?? null;
    const size = product?.sizes.find((s) => s.label === l.size);
    const problem = !q.data ? null : !product || !size ? "gone" : size.soldOut ? "sold_out" : null;
    return {
      ...l,
      product,
      problem,
      lineTotalCents: product && !problem ? product.priceCents * l.qty : 0,
    };
  });
  const valid = lines.filter((l) => l.product && !l.problem);
  return {
    cart,
    lines,
    loading: ids.length > 0 && q.isPending,
    // The price the customer is looking at travels with the order so the server can flag changes.
    validLines: valid.map(({ productId, size, qty, product }) => ({
      productId,
      size,
      qty,
      unitPriceCents: product!.priceCents,
    })),
    subtotalCents: valid.reduce((a, l) => a + l.lineTotalCents, 0),
    hasProblems: lines.some((l) => l.problem),
    refetch: () => q.refetch(),
  };
}
