import { Link } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";

import { useCart } from "@/lib/cart";
import { formatMoney } from "@/shared/money";
import type { PublicProduct } from "@/shared/types";

export function ProductCard({ p }: { p: PublicProduct }) {
  const cart = useCart();
  return (
    <div className="group rounded-3xl bg-card p-3 shadow-sm ring-1 ring-border transition hover:-translate-y-1 hover:shadow-md">
      <Link
        to="/productos/$slug"
        params={{ slug: p.slug }}
        className="relative block overflow-hidden rounded-2xl bg-muted"
      >
        {p.imageUrl ? (
          <img
            src={p.imageUrl}
            alt={p.name}
            loading="lazy"
            className="aspect-square w-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <div className="aspect-square w-full" />
        )}
        {p.soldOut ? (
          <span className="absolute left-2 top-2 rounded-full bg-foreground/80 px-3 py-1 text-xs font-bold text-background">
            Agotado
          </span>
        ) : p.compareAtCents ? (
          <span className="absolute left-2 top-2 rounded-full bg-primary px-3 py-1 text-xs font-bold text-primary-foreground">
            Oferta
          </span>
        ) : null}
      </Link>
      <div className="flex items-end justify-between gap-2 px-1 pt-3">
        <div className="min-w-0">
          <Link
            to="/productos/$slug"
            params={{ slug: p.slug }}
            className="block truncate font-display font-medium text-foreground"
          >
            {p.name}
          </Link>
          <p className="text-sm">
            <span className="font-bold text-primary">{formatMoney(p.priceCents)}</span>
            {p.compareAtCents && (
              <span className="ml-2 text-muted-foreground line-through">
                {formatMoney(p.compareAtCents)}
              </span>
            )}
          </p>
        </div>
        <button
          onClick={() => p.defaultSize && cart.add(p.id, p.defaultSize)}
          disabled={p.soldOut}
          aria-label={`Agregar ${p.name} al carrito`}
          className="shrink-0 rounded-full bg-sky p-2.5 text-primary-foreground transition hover:bg-primary disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-sky"
        >
          <ShoppingBag className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
