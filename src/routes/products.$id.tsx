import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { Minus, Plus, Truck, RotateCcw } from "lucide-react";
import { money, products, useCart } from "@/lib/shop";
import { ProductCard } from "@/components/site/ProductCard";

export const Route = createFileRoute("/products/$id")({
  loader: ({ params }) => {
    const product = products.find((p) => p.id === params.id);
    if (!product) throw notFound();
    return { product };
  },
  head: ({ loaderData }) => {
    const t = loaderData ? `${loaderData.product.name} — Kidloo` : "Product — Kidloo";
    const d = loaderData?.product.description ?? "Baby and kids clothing at Kidloo.";
    return { meta: [{ title: t }, { name: "description", content: d }, { property: "og:title", content: t }, { property: "og:description", content: d }, { property: "og:type", content: "product" }, { name: "twitter:card", content: "summary_large_image" }] };
  },
  notFoundComponent: () => (
    <div className="mx-auto max-w-md py-24 text-center"><h1 className="text-3xl font-semibold">Product not found</h1><Link to="/shop" className="mt-4 inline-block font-bold text-primary">Back to shop</Link></div>
  ),
  errorComponent: () => <div className="py-24 text-center">Something went wrong loading this product.</div>,
  component: ProductPage,
});

const sizes = ["0-6M", "6-12M", "1-2Y", "2-3Y", "3-4Y", "4-5Y"];

function ProductPage() {
  const { product: p } = Route.useLoaderData();
  const cart = useCart();
  const [size, setSize] = useState(sizes[1]!);
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(false);
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <nav className="mb-6 text-sm text-muted-foreground"><Link to="/shop" className="hover:text-primary">Shop</Link> / {p.category}</nav>
      <div className="grid gap-12 md:grid-cols-2">
        <div className="overflow-hidden rounded-[2.5rem] bg-sky-soft">
          <img src={p.image} alt={p.name} className="aspect-square w-full object-cover" />
        </div>
        <div>
          <p className="font-semibold text-sky">{p.category} · {p.age}</p>
          <h1 className="mt-1 text-4xl font-semibold">{p.name}</h1>
          <p className="mt-3 text-2xl"><span className="font-bold text-primary">{money(p.price)}</span>{p.oldPrice && <span className="ml-3 text-lg text-muted-foreground line-through">{money(p.oldPrice)}</span>}</p>
          <p className="mt-5 leading-relaxed text-muted-foreground">{p.description}</p>
          <h2 className="mb-3 mt-8 font-semibold">Size</h2>
          <div className="flex flex-wrap gap-2">
            {sizes.map((s) => <button key={s} onClick={() => setSize(s)} className={`rounded-full border-2 px-4 py-1.5 font-semibold ${size === s ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary"}`}>{s}</button>)}
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="flex items-center rounded-full bg-secondary">
              <button aria-label="Decrease" onClick={() => setQty(Math.max(1, qty - 1))} className="p-3"><Minus className="h-4 w-4" /></button>
              <span className="w-8 text-center font-bold">{qty}</span>
              <button aria-label="Increase" onClick={() => setQty(qty + 1)} className="p-3"><Plus className="h-4 w-4" /></button>
            </div>
            <button onClick={() => { cart.add(p.id, size, qty); setAdded(true); }} className="rounded-full bg-primary px-8 py-3 font-bold text-primary-foreground hover:scale-105">Add to cart</button>
          </div>
          {added && <p className="mt-4 font-semibold text-sky">Added to your cart! <Link to="/cart" className="text-primary underline">View cart</Link></p>}
          <div className="mt-10 space-y-3 rounded-3xl bg-muted p-5 text-sm">
            <p className="flex gap-3"><Truck className="h-5 w-5 text-sky" /> Free shipping on orders over $50</p>
            <p className="flex gap-3"><RotateCcw className="h-5 w-5 text-sky" /> Free returns within 30 days</p>
          </div>
        </div>
      </div>
      <h2 className="mb-6 mt-20 text-3xl font-semibold">You may also like</h2>
      <div className="grid grid-cols-2 gap-5 md:grid-cols-4">{products.filter((x) => x.id !== p.id).slice(0, 4).map((x) => <ProductCard key={x.id} p={x} />)}</div>
    </div>
  );
}
