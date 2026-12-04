import { Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Facebook,
  Instagram,
  Mail,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  ShoppingBag,
  X,
} from "lucide-react";

import { useCart } from "@/lib/cart";
import { useSiteShell } from "@/lib/site";
import { CloudEdge } from "./Decor";

const nav = [
  { to: "/", label: "Inicio" },
  { to: "/tienda", label: "Tienda" },
  { to: "/nosotros", label: "Nosotros" },
  { to: "/contacto", label: "Contacto" },
] as const;

/** Two-tone wordmark: the store name split in half (sky + primary), or the uploaded logo. */
export function Logo() {
  const { settings } = useSiteShell();
  const name = settings.storeName;
  const half = Math.ceil(name.length / 2);
  return (
    <Link
      to="/"
      className="font-display text-2xl font-bold tracking-tight"
      aria-label={`${name} — inicio`}
    >
      {settings.logoUrl ? (
        <img src={settings.logoUrl} alt={name} className="h-9 w-auto" />
      ) : (
        <>
          <span className="text-sky">{name.slice(0, half)}</span>
          <span className="text-primary">{name.slice(half)}</span>
        </>
      )}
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
            <Link
              key={n.to}
              to={n.to}
              className="font-semibold text-muted-foreground hover:text-primary"
              activeProps={{ className: "text-primary" }}
              activeOptions={{ exact: n.to === "/" }}
            >
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <Link
            to="/carrito"
            aria-label={`Carrito (${count})`}
            className="relative rounded-full bg-secondary p-2.5 text-secondary-foreground hover:bg-accent"
          >
            <ShoppingBag className="h-5 w-5" />
            {count > 0 && (
              <span className="absolute -right-1 -top-1 grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-xs font-bold text-primary-foreground">
                {count}
              </span>
            )}
          </Link>
          <button
            className="rounded-full p-2.5 md:hidden"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
      {open && (
        <nav className="flex flex-col gap-1 border-t border-border px-4 py-3 md:hidden">
          {nav.map((n) => (
            <Link
              key={n.to}
              to={n.to}
              onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 font-semibold hover:bg-secondary"
            >
              {n.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
}

/** Internal paths become router links; anything else is a plain anchor. */
export function SmartLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  if (href.startsWith("/")) {
    return (
      <a href={href} className={className}>
        {children}
      </a>
    );
  }
  return (
    <a href={href} className={className} target="_blank" rel="noreferrer">
      {children}
    </a>
  );
}

export function Footer() {
  const { settings, content } = useSiteShell();
  const footer = content.footer;
  const wa = settings.whatsappNumber;
  return (
    <footer className="mt-20 text-deep">
      <CloudEdge />
      <div className="bg-deep text-deep-foreground">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:grid-cols-4">
          <div>
            <Logo />
            {footer.tagline && <p className="mt-3 text-sm opacity-90">{footer.tagline}</p>}
            <ul className="mt-4 space-y-2 text-sm opacity-90">
              {settings.address && (
                <li className="flex gap-2">
                  <MapPin className="h-4 w-4 shrink-0" /> {settings.address}
                </li>
              )}
              {settings.contactPhone && (
                <li className="flex gap-2">
                  <Phone className="h-4 w-4 shrink-0" /> {settings.contactPhone}
                </li>
              )}
              {wa && (
                <li>
                  <a
                    className="flex gap-2 hover:underline"
                    href={`https://wa.me/${wa}`}
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" /> WhatsApp
                  </a>
                </li>
              )}
              {settings.contactEmail && (
                <li className="flex gap-2">
                  <Mail className="h-4 w-4 shrink-0" /> {settings.contactEmail}
                </li>
              )}
            </ul>
          </div>
          {footer.columns.map((col) => (
            <div key={col.title}>
              <h4 className="mb-3 text-lg font-semibold">{col.title}</h4>
              <ul className="space-y-2 text-sm opacity-90">
                {col.links.map((l) => (
                  <li key={l.label + l.href}>
                    <SmartLink href={l.href} className="hover:underline">
                      {l.label}
                    </SmartLink>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 border-t border-deep-foreground/20 px-4 py-5 text-sm opacity-80">
          <span>{footer.copyright}</span>
          <span className="flex gap-3">
            {settings.instagramUrl && (
              <a
                href={settings.instagramUrl}
                aria-label="Instagram"
                target="_blank"
                rel="noreferrer"
              >
                <Instagram className="h-4 w-4" />
              </a>
            )}
            {settings.facebookUrl && (
              <a href={settings.facebookUrl} aria-label="Facebook" target="_blank" rel="noreferrer">
                <Facebook className="h-4 w-4" />
              </a>
            )}
            {settings.tiktokUrl && (
              <a
                href={settings.tiktokUrl}
                target="_blank"
                rel="noreferrer"
                className="text-xs font-bold"
              >
                TikTok
              </a>
            )}
          </span>
        </div>
      </div>
    </footer>
  );
}
