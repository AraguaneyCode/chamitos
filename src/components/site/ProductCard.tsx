import { Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";
import { money, useCart, type Product } from "@/lib/shop";

export function ProductCard({ p }: { p: Product }) {
  const cart = useCart();
  return (
    <div className="group rounded-3xl bg-card p-3 shadow-sm ring-1 ring-border transition hover:-translate-y-1 hover:shadow-md">
      <Link to="/products/$id" params={{ id: p.id }} className="block overflow-hidden rounded-2xl bg-muted">
        <img src={p.image} alt={p.name} loading="lazy" className="aspect-square w-full object-cover transition group-hover:scale-105" />
      </Link>
      <div className="flex items-end justify-between gap-2 px-1 pt-3">
        <div className="min-w-0">
          <Link to="/products/$id" params={{ id: p.id }} className="block truncate font-display font-medium text-foreground">{p.name}</Link>
          <p className="text-sm">
            <span className="font-bold text-primary">{money(p.price)}</span>
            {p.oldPrice && <span className="ml-2 text-muted-foreground line-through">{money(p.oldPrice)}</span>}
          </p>
        </div>
        <button onClick={() => cart.add(p.id, p.age)} aria-label={`Add ${p.name} to cart`} className="shrink-0 rounded-full bg-sky p-2.5 text-primary-foreground transition hover:bg-primary">
          <ShoppingBag className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
