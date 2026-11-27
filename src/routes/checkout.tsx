import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { money, useCart } from "@/lib/shop";

export const Route = createFileRoute("/checkout")({
  head: () => ({ meta: [{ title: "Checkout — Kidloo" }, { name: "description", content: "Complete your Kidloo order." }, { property: "og:title", content: "Checkout — Kidloo" }, { property: "og:description", content: "Complete your Kidloo order." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Checkout,
});

const fields = [["Full name", "text"], ["Email", "email"], ["Address", "text"], ["City", "text"], ["Postal code", "text"], ["Card number", "text"]] as const;

function Checkout() {
  const cart = useCart();
  const [done, setDone] = useState(false);
  if (done)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-4xl font-semibold">Thank you! 🎉</h1>
        <p className="mt-2 text-muted-foreground">Your order is on its way. (This is a demo — no payment was taken.)</p>
        <Link to="/shop" className="mt-6 inline-block rounded-full bg-primary px-7 py-3 font-bold text-primary-foreground">Keep shopping</Link>
      </div>
    );
  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 md:grid-cols-[1fr_320px]">
      <form onSubmit={(e) => { e.preventDefault(); cart.clear(); setDone(true); }}>
        <h1 className="text-4xl font-semibold">Checkout</h1>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {fields.map(([l, t]) => (
            <label key={l} className={l === "Address" || l === "Card number" ? "sm:col-span-2" : ""}>
              <span className="mb-1 block text-sm font-semibold">{l}</span>
              <input required type={t} className="w-full rounded-2xl border border-input bg-card px-4 py-3 outline-hidden focus:ring-2 focus:ring-ring" />
            </label>
          ))}
        </div>
        <button className="mt-8 rounded-full bg-primary px-8 py-3 font-bold text-primary-foreground">Place order</button>
      </form>
      <aside className="h-fit rounded-3xl bg-sky-soft p-6">
        <h2 className="text-xl font-semibold">Your order</h2>
        <ul className="mt-4 space-y-2 text-sm">{cart.lines.map((l) => <li key={l.id + l.size} className="flex justify-between gap-2"><span className="truncate">{l.qty}× {l.product.name}</span><span>{money(l.qty * l.product.price)}</span></li>)}</ul>
        <p className="mt-4 flex justify-between border-t border-border pt-3 font-bold"><span>Subtotal</span><span>{money(cart.subtotal)}</span></p>
      </aside>
    </div>
  );
}
