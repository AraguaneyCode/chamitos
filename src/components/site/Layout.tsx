import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Menu, ShoppingBag, X, Instagram, Facebook, Phone, Mail, MapPin } from "lucide-react";
import { useCart } from "@/lib/shop";
import { CloudEdge } from "./Decor";

const nav = [
  { to: "/", label: "Home" },
  { to: "/shop", label: "Shop" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
] as const;

export function Logo() {
  return (
    <Link to="/" className="font-display text-2xl font-bold tracking-tight">
      <span className="text-sky">Kid</span><span className="text-primary">loo</span>
    </Link>
  );
}

export function Header() {
  const { count } = useCart();
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3">
        <Logo />
        <nav className="hidden gap-8 md:flex">
          {nav.map((n) => (
            <Link key={n.to} to={n.to} className="font-semibold text-muted-foreground hover:text-primary" activeProps={{ className: "text-primary" }} activeOptions={{ exact: true }}>{n.label}</Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link to="/cart" aria-label="Cart" className="relative rounded-full bg-secondary p-2.5 text-secondary-foreground hover:bg-accent">
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">{count}</span>}
          </Link>
          <button className="rounded-full p-2.5 md:hidden" aria-label="Menu" onClick={() => setOpen(!open)}>{open ? <X /> : <Menu />}</button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col gap-1 border-t border-border px-4 py-3 md:hidden">
          {nav.map((n) => <Link key={n.to} to={n.to} onClick={() => setOpen(false)} className="rounded-lg px-3 py-2 font-semibold hover:bg-secondary">{n.label}</Link>)}
        </nav>
      )}
    </header>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 text-deep">
      <CloudEdge />
      <div className="bg-deep text-deep-foreground">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4">
          <div>
            <Logo />
            <ul className="mt-4 space-y-2 text-sm opacity-90">
              <li className="flex gap-2"><MapPin className="h-4 w-4" /> 24 Cotton Lane, Sunnyvale</li>
              <li className="flex gap-2"><Phone className="h-4 w-4" /> (555) 012-3456</li>
              <li className="flex gap-2"><Mail className="h-4 w-4" /> hello@kidloo.shop</li>
            </ul>
          </div>
          {[["Shop", ["Newborn", "Baby", "Toddler", "Sale"]], ["Help", ["Shipping", "Returns", "Size guide", "FAQ"]], ["Company", ["About us", "Blog", "Careers", "Contact"]]].map(([t, items]) => (
            <div key={t as string}>
              <h4 className="mb-3 text-lg font-semibold">{t as string}</h4>
              <ul className="space-y-2 text-sm opacity-90">{(items as string[]).map((i) => <li key={i}><Link to="/shop" className="hover:underline">{i}</Link></li>)}</ul>
            </div>
          ))}
        </div>
        <div className="mx-auto flex max-w-7xl items-center justify-between border-t border-deep-foreground/20 px-4 py-5 text-sm opacity-80">
          <span>© 2026 Kidloo. Made with love for little ones.</span>
          <span className="flex gap-3"><Instagram className="h-4 w-4" /><Facebook className="h-4 w-4" /></span>
        </div>
      </div>
    </footer>
  );
}
