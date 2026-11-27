import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import hero from "@/assets/hero.jpg.asset.json";
import age2 from "@/assets/age2.jpg.asset.json";
import age4 from "@/assets/age4.jpg.asset.json";
import p3 from "@/assets/p3.jpg.asset.json";
import p6 from "@/assets/p6.jpg.asset.json";

export const images = { hero: hero.url, age2: age2.url, age4: age4.url, p3: p3.url, p6: p6.url };

export type Product = {
  id: string;
  name: string;
  price: number;
  oldPrice?: number;
  category: string;
  age: string;
  image: string;
  description: string;
};

export const categories = ["Bodysuits", "Rompers", "Outerwear", "Knitwear", "Sets", "Blankets"];
export const ages = ["0-6 Months", "6-12 Months", "1-3 Years", "3-5 Years"];

export const products: Product[] = [
  { id: "teddy-snowsuit", name: "Teddy Bear Snowsuit", price: 48, oldPrice: 60, category: "Outerwear", age: "6-12 Months", image: images.p3, description: "A cosy hooded snowsuit with little bear ears, soft fleece lining and easy snap closures." },
  { id: "muslin-swaddle", name: "Muslin Swaddle & Beanie", price: 32, category: "Blankets", age: "0-6 Months", image: images.p6, description: "Breathable organic cotton muslin swaddle paired with a matching knit beanie." },
  { id: "mint-sweater", name: "Mint Knit Sweater", price: 36, category: "Knitwear", age: "1-3 Years", image: images.age2, description: "Chunky mint knit sweater, soft on the skin and warm for chilly days." },
  { id: "navy-pinafore", name: "Navy Pinafore Dress", price: 42, oldPrice: 50, category: "Sets", age: "3-5 Years", image: images.age4, description: "Classic navy pinafore with a crisp white shirt, perfect for special days." },
  { id: "denim-overalls", name: "Denim Overalls Set", price: 39, category: "Rompers", age: "1-3 Years", image: images.hero, description: "Soft stretch denim overalls with a striped tee — made for crawling and playing." },
  { id: "snug-bodysuit", name: "Snug Cotton Bodysuit", price: 18, category: "Bodysuits", age: "0-6 Months", image: images.p6, description: "Everyday organic cotton bodysuit with envelope neckline." },
  { id: "bear-hoodie", name: "Little Bear Hoodie", price: 29, category: "Outerwear", age: "1-3 Years", image: images.p3, description: "Plush hoodie with ears, for adventures in the park." },
  { id: "garden-knit", name: "Garden Knit Cardigan", price: 34, category: "Knitwear", age: "6-12 Months", image: images.age2, description: "Lightweight knitted cardigan with wooden buttons." },
];

export const money = (n: number) => `$${n.toFixed(2)}`;

type Line = { id: string; qty: number; size: string };
type Cart = {
  lines: (Line & { product: Product })[];
  count: number;
  subtotal: number;
  add: (id: string, size: string, qty?: number) => void;
  setQty: (id: string, size: string, qty: number) => void;
  clear: () => void;
};
const CartCtx = createContext<Cart | null>(null);

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<Line[]>([]);
  useEffect(() => {
    try { setLines(JSON.parse(localStorage.getItem("kidloo-cart") ?? "[]") as Line[]); } catch { /* ignore */ }
  }, []);
  const save = (next: Line[]) => { setLines(next); localStorage.setItem("kidloo-cart", JSON.stringify(next)); };
  const full = lines.flatMap((l) => { const product = products.find((p) => p.id === l.id); return product ? [{ ...l, product }] : []; });
  const value: Cart = {
    lines: full,
    count: lines.reduce((a, l) => a + l.qty, 0),
    subtotal: full.reduce((a, l) => a + l.qty * l.product.price, 0),
    add: (id, size, qty = 1) => {
      const ex = lines.find((l) => l.id === id && l.size === size);
      save(ex ? lines.map((l) => (l === ex ? { ...l, qty: l.qty + qty } : l)) : [...lines, { id, size, qty }]);
    },
    setQty: (id, size, qty) => save(qty <= 0 ? lines.filter((l) => !(l.id === id && l.size === size)) : lines.map((l) => (l.id === id && l.size === size ? { ...l, qty } : l))),
    clear: () => save([]),
  };
  return <CartCtx.Provider value={value}>{children}</CartCtx.Provider>;
}

export function useCart() {
  const c = useContext(CartCtx);
  if (!c) throw new Error("useCart outside CartProvider");
  return c;
}
