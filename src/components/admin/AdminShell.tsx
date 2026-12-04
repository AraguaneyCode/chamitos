import { useQuery } from "@tanstack/react-query";
import { Link, Outlet, useLocation, useRouter } from "@tanstack/react-router";
import { ExternalLink, LogOut, PanelLeft } from "lucide-react";
import { useEffect, useState } from "react";

import { logoutFn } from "@/server/fns/admin-auth";
import { countNewOrdersFn } from "@/server/fns/admin-orders";
import type { AdminUser } from "@/shared/types";
import { isActive, NAV, TABS, type NavItem } from "./nav";

const SIDEBAR_KEY = "kidloo-admin-sidebar";

export const newOrdersQuery = {
  queryKey: ["admin", "newOrders"] as const,
  queryFn: () => countNewOrdersFn(),
  refetchInterval: 60_000,
};

function Badge({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span
      className="ml-auto min-w-5 rounded-full bg-a-red px-1.5 text-center text-[12px] font-semibold leading-5 text-white"
      aria-label={`${n} nuevos`}
    >
      {n > 99 ? "99+" : n}
    </span>
  );
}

export function AdminShell({ admin }: { admin: AdminUser }) {
  const { pathname } = useLocation();
  const router = useRouter();
  const newOrders = useQuery(newOrdersQuery).data ?? 0;
  const [open, setOpen] = useState(true);
  useEffect(() => {
    try {
      setOpen(localStorage.getItem(SIDEBAR_KEY) !== "closed");
    } catch {
      /* default open */
    }
  }, []);
  const toggle = () => {
    setOpen((o) => {
      try {
        localStorage.setItem(SIDEBAR_KEY, o ? "closed" : "open");
      } catch {
        /* ignore */
      }
      return !o;
    });
  };
  const logout = async () => {
    await logoutFn();
    await router.navigate({ to: "/admin/login" });
  };
  const visible = (i: NavItem) => !i.ownerOnly || admin.isOwner;

  return (
    <div className="min-h-dvh">
      {open && (
        <aside
          className="a-material fixed inset-y-0 left-0 z-30 hidden w-[260px] flex-col border-r border-a-separator md:flex"
          aria-label="Navegación"
        >
          <div className="flex h-14 items-center justify-between px-4">
            <span className="text-[15px] font-semibold">Administración</span>
            <button
              onClick={toggle}
              aria-label="Ocultar barra lateral"
              className="grid h-9 w-9 place-items-center rounded-lg text-a-secondary hover:bg-a-fill"
            >
              <PanelLeft className="h-[18px] w-[18px]" />
            </button>
          </div>
          <nav className="flex-1 overflow-y-auto px-2 pb-4">
            {NAV.map((g) => (
              <div key={g.title} className="mt-4 first:mt-1">
                <h2 className="px-3 pb-1 text-[11px] font-semibold uppercase tracking-wide text-a-secondary">
                  {g.title}
                </h2>
                <ul>
                  {g.items.filter(visible).map((item) => {
                    const active = isActive(pathname, item.to);
                    return (
                      <li key={item.to}>
                        <Link
                          to={item.to}
                          aria-current={active ? "page" : undefined}
                          className={`flex min-h-9 items-center gap-2.5 rounded-lg px-3 text-[15px] ${active ? "bg-a-accent text-a-on-accent" : "hover:bg-a-fill"}`}
                        >
                          <item.icon
                            className={`h-[18px] w-[18px] shrink-0 ${active ? "" : "text-a-accent-text"}`}
                          />
                          {item.label}
                          {item.badge === "newOrders" && <Badge n={newOrders} />}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
          <div className="border-t border-a-separator p-2">
            <a
              href="/"
              target="_blank"
              rel="noreferrer"
              className="flex min-h-9 items-center gap-2.5 rounded-lg px-3 text-[15px] hover:bg-a-fill"
            >
              <ExternalLink className="h-[18px] w-[18px] text-a-secondary" /> Ver tienda
            </a>
            <button
              onClick={logout}
              className="flex min-h-9 w-full items-center gap-2.5 rounded-lg px-3 text-left text-[15px] hover:bg-a-fill"
            >
              <LogOut className="h-[18px] w-[18px] text-a-secondary" /> Cerrar sesión
              <span className="ml-auto truncate text-[13px] text-a-secondary">{admin.name}</span>
            </button>
          </div>
        </aside>
      )}

      <div className={open ? "md:pl-[260px]" : ""}>
        {!open && (
          <button
            onClick={toggle}
            aria-label="Mostrar barra lateral"
            className="fixed left-3 top-3 z-30 hidden h-9 w-9 place-items-center rounded-lg text-a-secondary hover:bg-a-fill md:grid"
          >
            <PanelLeft className="h-[18px] w-[18px]" />
          </button>
        )}
        <main className="mx-auto max-w-5xl px-4 pb-28 pt-6 md:px-8 md:pb-16 md:pt-10">
          <Outlet />
        </main>
      </div>

      <nav
        className="a-material fixed inset-x-0 bottom-0 z-30 border-t border-a-separator pb-[env(safe-area-inset-bottom)] md:hidden"
        aria-label="Secciones"
      >
        <ul className="grid grid-cols-5">
          {TABS.map((t) => {
            const active = isActive(pathname, t.to);
            return (
              <li key={t.to}>
                <Link
                  to={t.to}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 text-[11px] font-medium ${active ? "text-a-accent-text" : "text-a-secondary"}`}
                >
                  <t.icon className="h-6 w-6" strokeWidth={active ? 2.25 : 1.75} />
                  {t.label}
                  {t.badge === "newOrders" && newOrders > 0 && (
                    <span className="absolute left-1/2 top-1 ml-2 min-w-4 rounded-full bg-a-red px-1 text-center text-[11px] leading-4 text-white">
                      {newOrders > 99 ? "99+" : newOrders}
                    </span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
