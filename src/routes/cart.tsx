import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, Trash2 } from "lucide-react";
import { money, useCart } from "@/lib/shop";

export const Route = createFileRoute("/cart")({
  head: () => ({ meta: [{ title: "Your cart — Kidloo" }, { name: "description", content: "Review the items in your Kidloo cart." }, { property: "og:title", content: "Your cart — Kidloo" }, { property: "og:description", content: "Review the items in your Kidloo cart." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: CartPage,
});

function CartPage() {
  const cart = useCart();
  const shipping = cart.subtotal >= 50 || cart.subtotal === 0 ? 0 : 5.99;
  if (cart.lines.length === 0)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-4xl font-semibold">Your cart is empty</h1>
        <p className="mt-2 text-muted-foreground">Let's find something cute!</p>
        <Link to="/shop" className="mt-6 inline-block rounded-full bg-primary px-7 py-3 font-bold text-primary-foreground">Go shopping</Link>
      </div>
    );
  return (
    <div className="mx-auto max-w-6xl px-4 py-12">
      <h1 className="text-4xl font-semibold">Your cart</h1>
      <div className="mt-8 grid gap-10 md:grid-cols-[1fr_340px]">
        <ul className="space-y-4">
          {cart.lines.map((l) => (
            <li key={l.id + l.size} className="grid grid-cols-[80px_minmax(0,1fr)_auto] items-center gap-4 rounded-3xl bg-card p-3 ring-1 ring-border">
              <img src={l.product.image} alt="" className="h-20 w-20 rounded-2xl object-cover" />
              <div className="min-w-0">
                <Link to="/products/$id" params={{ id: l.id }} className="block truncate font-display font-medium">{l.product.name}</Link>
                <p className="text-sm text-muted-foreground">Size {l.size} · {money(l.product.price)}</p>
                <div className="mt-2 inline-flex items-center rounded-full bg-secondary">
                  <button aria-label="Decrease" onClick={() => cart.setQty(l.id, l.size, l.qty - 1)} className="p-2"><Minus className="h-3 w-3" /></button>
                  <span className="w-6 text-center text-sm font-bold">{l.qty}</span>
                  <button aria-label="Increase" onClick={() => cart.setQty(l.id, l.size, l.qty + 1)} className="p-2"><Plus className="h-3 w-3" /></button>
                </div>
              </div>
              <div className="text-right">
                <p className="font-bold">{money(l.qty * l.product.price)}</p>
                <button aria-label="Remove" onClick={() => cart.setQty(l.id, l.size, 0)} className="mt-2 text-muted-foreground hover:text-destructive"><Trash2 className="h-4 w-4" /></button>
              </div>
            </li>
          ))}
        </ul>
        <aside className="h-fit rounded-3xl bg-sky-soft p-6">
          <h2 className="text-xl font-semibold">Order summary</h2>
          <dl className="mt-4 space-y-2">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{money(cart.subtotal)}</dd></div>
            <div className="flex justify-between"><dt>Shipping</dt><dd>{shipping ? money(shipping) : "Free"}</dd></div>
            <div className="flex justify-between border-t border-border pt-2 text-lg font-bold"><dt>Total</dt><dd>{money(cart.subtotal + shipping)}</dd></div>
          </dl>
          <Link to="/checkout" className="mt-6 block rounded-full bg-primary py-3 text-center font-bold text-primary-foreground">Checkout</Link>
        </aside>
      </div>
    </div>
  );
}
