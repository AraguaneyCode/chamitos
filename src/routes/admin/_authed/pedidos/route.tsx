import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { createFileRoute, Link, Outlet, useMatch, useNavigate } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useEffect, useState } from "react";
import { z } from "zod";

import { formatShortDate } from "@/components/admin/format";
import { EmptyState, PageHeader } from "@/components/admin/Grouped";
import { STATUS_LABEL } from "@/components/admin/status";
import { StatusPill } from "@/components/admin/StatusPill";
import { listOrdersFn } from "@/server/fns/admin-orders";
import { formatMoney } from "@/shared/money";
import { ORDER_STATUSES } from "@/shared/types";

export const Route = createFileRoute("/admin/_authed/pedidos")({
  validateSearch: z.object({
    q: z.string().optional().catch(undefined),
    status: z.enum(ORDER_STATUSES).optional().catch(undefined),
  }),
  component: OrdersLayout,
});

export const ordersListKey = (f: object) => ["admin", "orders", f] as const;

function OrdersLayout() {
  const detail = useMatch({ from: "/admin/_authed/pedidos/$number", shouldThrow: false });
  return (
    <div className="lg:grid lg:grid-cols-[340px_minmax(0,1fr)] lg:gap-8">
      <div className={detail ? "hidden lg:block" : ""}>
        <OrderList activeNumber={detail ? Number(detail.params.number) : null} />
      </div>
      <div className={detail ? "" : "hidden lg:block"}>
        <Outlet />
      </div>
    </div>
  );
}

function OrderList({ activeNumber }: { activeNumber: number | null }) {
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const [q, setQ] = useState(search.q ?? "");
  useEffect(() => {
    const t = setTimeout(() => {
      if ((search.q ?? "") !== q)
        void navigate({ search: (p) => ({ ...p, q: q || undefined }), replace: true });
    }, 300);
    return () => clearTimeout(t);
  }, [q, search.q, navigate]);

  const filters = { q: search.q, status: search.status };
  const { data, isPending } = useQuery({
    queryKey: ordersListKey(filters),
    queryFn: () =>
      listOrdersFn({
        data: {
          ...(filters.q ? { q: filters.q } : {}),
          ...(filters.status ? { status: filters.status } : {}),
        },
      }),
    placeholderData: keepPreviousData,
    refetchInterval: 60_000,
  });

  return (
    <div className="lg:sticky lg:top-6">
      <PageHeader
        title="Pedidos"
        subtitle={data ? `${data.total} ${data.total === 1 ? "pedido" : "pedidos"}` : undefined}
      />
      <label className="mb-3 flex min-h-11 items-center gap-2 rounded-xl bg-a-fill px-3">
        <Search className="h-4 w-4 shrink-0 text-a-secondary" />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar número, nombre o teléfono"
          aria-label="Buscar pedidos"
          className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-a-secondary md:text-[15px]"
        />
      </label>
      <div
        className="-mx-4 mb-4 flex gap-2 overflow-x-auto px-4 pb-1"
        role="tablist"
        aria-label="Filtrar por estado"
      >
        {[undefined, ...ORDER_STATUSES].map((s) => {
          const active = search.status === s;
          return (
            <Link
              key={s ?? "all"}
              to="."
              search={(p: object) => ({ ...p, status: s })}
              role="tab"
              aria-selected={active}
              className={`inline-flex min-h-9 shrink-0 items-center rounded-full px-3.5 text-[13px] font-medium ${active ? "bg-a-label text-a-bg" : "bg-a-grouped"}`}
            >
              {s ? STATUS_LABEL[s] : "Todos"}
            </Link>
          );
        })}
      </div>
      {isPending ? (
        <div className="h-40 animate-pulse rounded-xl bg-a-grouped" />
      ) : !data?.items.length ? (
        <EmptyState
          title="No hay pedidos"
          text={
            search.q || search.status
              ? "Prueba con otra búsqueda o filtro."
              : "Cuando un cliente envíe su pedido, aparecerá aquí."
          }
        />
      ) : (
        <ul className="divide-y divide-a-separator overflow-hidden rounded-xl bg-a-grouped lg:max-h-[calc(100dvh-260px)] lg:overflow-y-auto">
          {data.items.map((o) => (
            <li key={o.number}>
              <Link
                to="/admin/pedidos/$number"
                params={{ number: String(o.number) }}
                search={(p: object) => p}
                aria-current={activeNumber === o.number ? "page" : undefined}
                className={`flex items-center gap-3 px-4 py-3 ${activeNumber === o.number ? "bg-a-accent/10" : "active:bg-a-fill"}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-[15px] font-semibold">{o.customerName}</span>
                    <span className="shrink-0 text-[15px] tabular-nums">
                      {formatMoney(o.totalCents)}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-[13px] text-a-secondary">
                    <span>
                      #{o.number} · {formatShortDate(o.createdAt)} · {o.itemCount}{" "}
                      {o.itemCount === 1 ? "artículo" : "artículos"}
                    </span>
                    <StatusPill status={o.status} />
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
