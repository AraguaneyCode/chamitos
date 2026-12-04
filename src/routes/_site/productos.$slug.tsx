import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus } from "lucide-react";

import { ProductCard } from "@/components/site/ProductCard";
import { useCart } from "@/lib/cart";
import { pageMeta, productQuery, productsQuery, shellQuery } from "@/lib/site";
import { formatMoney } from "@/shared/money";

export const Route = createFileRoute("/_site/productos/$slug")({
  loader: async ({ context, params }) => {
    const [product, shell] = await Promise.all([
      context.queryClient.ensureQueryData(productQuery(params.slug)),
      context.queryClient.ensureQueryData(shellQuery),
    ]);
    if (!product) throw notFound();
    return {
      name: product.name,
      description: product.description,
      store: shell.settings.storeName,
    };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? pageMeta(`${loaderData.name} — ${loaderData.store}`, loaderData.description, "product")
      : [],
  }),
  notFoundComponent: () => (
    <div className="mx-auto max-w-md py-24 text-center">
      <h1 className="text-3xl font-semibold">Producto no encontrado</h1>
      <Link to="/tienda" className="mt-4 inline-block font-bold text-primary">
        Volver a la tienda
      </Link>
    </div>
  ),
  component: ProductPage,
});

function ProductPage() {
  const { slug } = Route.useParams();
  const { data: p } = useSuspenseQuery(productQuery(slug));
  const related = useQuery(productsQuery(p ? { category: p.category.slug } : {}));
  const cart = useCart();
  const firstAvailable = p?.sizes.find((s) => !s.soldOut)?.label ?? null;
  const [size, setSize] = useState<string | null>(firstAvailable);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  const [imageIdx, setImageIdx] = useState(0);
  if (!p) return null;
  const image = p.images[imageIdx] ?? p.images[0];

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <nav className="mb-6 text-sm text-muted-foreground">
        <Link to="/tienda" className="hover:text-primary">
          Tienda
        </Link>{" "}
        /{" "}
        <Link to="/tienda" search={{ category: p.category.slug }} className="hover:text-primary">
          {p.category.name}
        </Link>
      </nav>
      <div className="grid gap-12 md:grid-cols-2">
        <div>
          <div className="overflow-hidden rounded-[2.5rem] bg-sky-soft">
            {image ? (
              <img src={image.url} alt={image.alt} className="aspect-square w-full object-cover" />
            ) : (
              <div className="aspect-square" />
            )}
          </div>
          {p.images.length > 1 && (
            <div className="mt-4 flex gap-3">
              {p.images.map((img, i) => (
                <button
                  key={img.url + i}
                  onClick={() => setImageIdx(i)}
                  aria-label={`Ver foto ${i + 1}`}
                  className={`overflow-hidden rounded-2xl ring-2 ${i === imageIdx ? "ring-primary" : "ring-transparent"}`}
                >
                  <img src={img.url} alt="" className="h-20 w-20 object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>
        <div>
          <p className="font-semibold text-sky">
            {p.category.name} · {p.ageGroup.name}
          </p>
          <h1 className="mt-1 text-4xl font-semibold">{p.name}</h1>
          <p className="mt-3 text-2xl">
            <span className="font-bold text-primary">{formatMoney(p.priceCents)}</span>
            {p.compareAtCents && (
              <span className="ml-3 text-lg text-muted-foreground line-through">
                {formatMoney(p.compareAtCents)}
              </span>
            )}
          </p>
          {p.soldOut && (
            <p className="mt-3 inline-block rounded-full bg-foreground/80 px-3 py-1 text-sm font-bold text-background">
              Agotado
            </p>
          )}
          <p className="mt-5 whitespace-pre-line leading-relaxed text-muted-foreground">
            {p.description}
          </p>
          <h2 className="mb-3 mt-8 font-semibold">Talla</h2>
          <div className="flex flex-wrap gap-2" role="radiogroup" aria-label="Talla">
            {p.sizes.map((s) => (
              <button
                key={s.label}
                role="radio"
                aria-checked={size === s.label}
                disabled={s.soldOut}
                onClick={() => setSize(s.label)}
                className={`rounded-full border-2 px-4 py-1.5 font-semibold disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through ${size === s.label ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}
              >
                {s.label}
                {s.soldOut && <span className="sr-only"> (agotada)</span>}
              </button>
            ))}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-full bg-secondary">
              <button
                aria-label="Menos"
                onClick={() => setQty(Math.max(1, qty - 1))}
                className="p-3"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span className="w-8 text-center font-bold" aria-live="polite">
                {qty}
              </span>
              <button
                aria-label="Más"
                onClick={() => setQty(Math.min(20, qty + 1))}
                className="p-3"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>
            <button
              disabled={!size || p.soldOut}
              onClick={() => {
                if (!size) return;
                cart.add(p.id, size, qty);
                setAdded(true);
              }}
              className="rounded-full bg-primary px-8 py-3 font-bold text-primary-foreground hover:scale-105 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:scale-100"
            >
              {p.soldOut ? "Agotado" : "Agregar al carrito"}
            </button>
          </div>
          {added && (
            <p className="mt-4 font-semibold text-sky" role="status">
              ¡Agregado a tu carrito!{" "}
              <Link to="/carrito" className="text-primary underline">
                Ver carrito
              </Link>
            </p>
          )}
        </div>
      </div>
      {(related.data?.filter((x) => x.id !== p.id).length ?? 0) > 0 && (
        <>
          <h2 className="mb-6 mt-20 text-3xl font-semibold">También te puede gustar</h2>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
            {related
              .data!.filter((x) => x.id !== p.id)
              .slice(0, 4)
              .map((x) => (
                <ProductCard key={x.id} p={x} />
              ))}
          </div>
        </>
      )}
    </div>
  );
}
