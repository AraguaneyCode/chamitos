import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export const CART_KEY = "kidloo-cart-v2";

export type CartLine = { productId: number; size: string; qty: number };

type Cart = {
  lines: CartLine[];
  count: number;
  add(productId: number, size: string, qty?: number): void;
  setQty(productId: number, size: string, qty: number): void;
  remove(productId: number, size: string): void;
  clear(): void;
};

const CartCtx = createContext<Cart | null>(null);

function isLine(v: unknown): v is CartLine {
  const l = v as CartLine;
  return (
    typeof l === "object" &&
    l !== null &&
    Number.isInteger(l.productId) &&
    typeof l.size === "string" &&
    Number.isInteger(l.qty) &&
    l.qty > 0
  );
}

function load(): CartLine[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(CART_KEY) ?? "[]");
    return Array.isArray(parsed) ? parsed.filter(isLine) : [];
  } catch {
    return [];
  }
}

function persist(lines: CartLine[]) {
  try {
    localStorage.setItem(CART_KEY, JSON.stringify(lines));
  } catch {
    /* storage unavailable (private mode) — cart lives in memory only */
  }
}

const same = (l: CartLine, productId: number, size: string) =>
  l.productId === productId && l.size === size;

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>([]);
  useEffect(() => setLines(load()), []);

  const update = useCallback((fn: (prev: CartLine[]) => CartLine[]) => {
    setLines((prev) => {
      const next = fn(prev);
      persist(next);
      return next;
    });
  }, []);

  const value = useMemo<Cart>(
    () => ({
      lines,
      count: lines.reduce((a, l) => a + l.qty, 0),
      add: (productId, size, qty = 1) =>
        update((prev) =>
          prev.some((l) => same(l, productId, size))
            ? prev.map((l) =>
                same(l, productId, size) ? { ...l, qty: Math.min(20, l.qty + qty) } : l,
              )
            : [...prev, { productId, size, qty }],
        ),
      setQty: (productId, size, qty) =>
        update((prev) =>
          qty <= 0
            ? prev.filter((l) => !same(l, productId, size))
            : prev.map((l) => (same(l, productId, size) ? { ...l, qty: Math.min(20, qty) } : l)),
        ),
      remove: (productId, size) => update((prev) => prev.filter((l) => !same(l, productId, size))),
      clear: () => update(() => []),
    }),
    [lines, update],
  );
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart(): Cart {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
