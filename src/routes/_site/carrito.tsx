import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";

import { useCartView } from "@/lib/cart-view";
import { pageMeta, shellQuery, useSiteShell } from "@/lib/site";
import { formatMoney } from "@/shared/money";

export const Route = createFileRoute("/_site/carrito")({
  loader: ({ context }) => context.queryClient.ensureQueryData(shellQuery),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? pageMeta(
          `${loaderData.content["cart.header"].title} — ${loaderData.settings.storeName}`,
          "Revisa los productos de tu carrito.",
        )
      : [],
  }),
  component: CartPage,
});

const PROBLEM = { gone: "Ya no está disponible", sold_out: "Talla agotada" } as const;

function CartPage() {
  const header = useSiteShell().content["cart.header"];
  const { cart, lines, loading, subtotalCents, validLines, hasProblems } = useCartView();

  if (cart.lines.length === 0)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-4xl font-semibold">Tu carrito está vacío</h1>
        <p className="mt-2 text-muted-foreground">¡Vamos a buscar algo lindo!</p>
        <Link
          to="/tienda"
          className="mt-6 inline-block rounded-full bg-primary px-7 py-3 font-bold text-primary-foreground"
        >
          Ir a la tienda
        </Link>
      </div>
    );

  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-4xl font-semibold">{header.title}</h1>
      {header.subtitle && <p className="mt-1 text-muted-foreground">{header.subtitle}</p>}
      <div className="mt-8 grid gap-10 md:grid-cols-[1fr_340px]">
        <ul className="space-y-4" aria-busy={loading}>
          {lines.map((l) => (
            <li
              key={l.productId + l.size}
              className={`grid grid-cols-[80px_minmax(0,1fr)_auto] items-center gap-4 rounded-3xl bg-card p-3 ring-1 ${l.problem ? "ring-destructive/50" : "ring-border"}`}
            >
              {l.product?.imageUrl ? (
                <img
                  src={l.product.imageUrl}
                  alt=""
                  className="h-20 w-20 rounded-2xl object-cover"
                />
              ) : (
                <div className="h-20 w-20 rounded-2xl bg-muted" />
              )}
              <div className="min-w-0">
                {l.product ? (
                  <Link
                    to="/productos/$slug"
                    params={{ slug: l.product.slug }}
                    className="block truncate font-display font-medium"
                  >
                    {l.product.name}
                  </Link>
                ) : (
                  <p className="font-display font-medium text-muted-foreground">
                    Producto no disponible
                  </p>
                )}
                <p className="text-sm text-muted-foreground">
                  Talla {l.size}
                  {l.product && ` · ${formatMoney(l.product.priceCents)}`}
                </p>
                {l.problem ? (
                  <p className="mt-1 text-sm font-semibold text-destructive">
                    {PROBLEM[l.problem]}
                  </p>
                ) : (
                  <div className="mt-2 inline-flex items-center rounded-full bg-secondary">
                    <button
                      aria-label="Menos"
                      onClick={() => cart.setQty(l.productId, l.size, l.qty - 1)}
                      className="p-2"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center text-sm font-bold">{l.qty}</span>
                    <button
                      aria-label="Más"
                      onClick={() => cart.setQty(l.productId, l.size, l.qty + 1)}
                      className="p-2"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                )}
              </div>
              <div className="text-right">
                {!l.problem && <p className="font-bold">{formatMoney(l.lineTotalCents)}</p>}
                <button
                  aria-label="Quitar del carrito"
                  onClick={() => cart.remove(l.productId, l.size)}
                  className="mt-2 p-1 text-muted-foreground hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
        <aside className="h-fit rounded-3xl bg-sky-soft p-6">
          <h2 className="text-xl font-semibold">Resumen</h2>
          <dl className="mt-4 space-y-2">
            <div className="flex justify-between">
              <dt>Subtotal</dt>
              <dd>{formatMoney(subtotalCents)}</dd>
            </div>
            <div className="flex justify-between gap-4 text-sm text-muted-foreground">
              <dt>Envío</dt>
              <dd className="text-right">Se calcula al elegir la entrega</dd>
            </div>
          </dl>
          {hasProblems && (
            <p className="mt-4 text-sm font-semibold text-destructive">
              Quita los productos no disponibles para continuar.
            </p>
          )}
          {validLines.length > 0 && !hasProblems ? (
            <Link
              to="/checkout"
              className="mt-6 block rounded-full bg-primary py-3 text-center font-bold text-primary-foreground"
            >
              Continuar
            </Link>
          ) : (
            <span
              aria-disabled
              className="mt-6 block rounded-full bg-primary/40 py-3 text-center font-bold text-primary-foreground"
            >
              Continuar
            </span>
          )}
        </aside>
      </div>
    </div>
  );
}
