import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight } from "lucide-react";

import { formatShortDate } from "@/components/admin/format";
import { EmptyState, GroupedSection, PageHeader } from "@/components/admin/Grouped";
import { KpiTile } from "@/components/admin/KpiTile";
import { SalesChart } from "@/components/admin/SalesChart";
import { StatusPill } from "@/components/admin/StatusPill";
import { getDashboardFn } from "@/server/fns/admin-stats";
import { formatMoney } from "@/shared/money";

export const Route = createFileRoute("/admin/_authed/")({
  component: Resumen,
});

const monthName = new Intl.DateTimeFormat("es-VE", {
  month: "long",
  timeZone: "America/Caracas",
}).format(new Date());

function Resumen() {
  const { admin } = Route.useRouteContext();
  const { data: d } = useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: () => getDashboardFn(),
    refetchInterval: 60_000,
  });

  return (
    <>
      <PageHeader title="Resumen" subtitle={`Hola, ${admin.name.split(" ")[0]}`} />
      {!d ? (
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[92px] animate-pulse rounded-xl bg-a-grouped" />
          ))}
        </div>
      ) : (
        <>
          <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <KpiTile
              label="Pedidos nuevos"
              value={d.newOrders}
              detail="Por atender"
              to="/admin/pedidos?status=nuevo"
            />
            <KpiTile
              label="Sin confirmar +24 h"
              value={d.toConfirm}
              detail={d.toConfirm ? "Escríbeles hoy" : "Todo al día"}
              to="/admin/pedidos?status=nuevo"
            />
            <KpiTile
              label={`Ventas de ${monthName}`}
              value={formatMoney(d.monthSalesCents)}
              detail={`${d.monthOrders} ${d.monthOrders === 1 ? "pedido" : "pedidos"}`}
            />
            <KpiTile
              label="Ticket promedio"
              value={formatMoney(d.avgTicketCents)}
              detail="Este mes"
            />
          </div>

          <GroupedSection
            title="Ventas · últimos 30 días"
            footer="Cuentan los pedidos pagados, enviados y entregados, con envío incluido."
          >
            <div className="p-4">
              <SalesChart data={d.daily} />
            </div>
          </GroupedSection>

          <div className="grid gap-x-6 lg:grid-cols-2">
            <GroupedSection title="Más vendidos · 30 días">
              {d.bestSellers.length ? (
                d.bestSellers.map((b, i) => (
                  <div key={b.name} className="flex items-center gap-3 px-4 py-2.5 text-[15px]">
                    <span className="w-5 text-a-secondary tabular-nums">{i + 1}</span>
                    <span className="min-w-0 flex-1 truncate">{b.name}</span>
                    <span className="text-a-secondary tabular-nums">{b.qty} uds.</span>
                  </div>
                ))
              ) : (
                <p className="px-4 py-3 text-[15px] text-a-secondary">
                  Aún no hay ventas en este período.
                </p>
              )}
            </GroupedSection>

            <GroupedSection title="Últimos pedidos">
              {d.latest.length ? (
                d.latest.map((o) => (
                  <Link
                    key={o.number}
                    to="/admin/pedidos/$number"
                    params={{ number: String(o.number) }}
                    className="flex items-center gap-3 px-4 py-2.5 active:bg-a-fill"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[15px]">{o.customerName}</p>
                      <p className="text-[13px] text-a-secondary">
                        #{o.number} · {formatShortDate(o.createdAt)}
                      </p>
                    </div>
                    <StatusPill status={o.status} />
                    <span className="w-20 text-right text-[15px] tabular-nums">
                      {formatMoney(o.totalCents)}
                    </span>
                    <ChevronRight className="h-4 w-4 text-a-secondary" />
                  </Link>
                ))
              ) : (
                <div className="p-2">
                  <EmptyState
                    title="Sin pedidos todavía"
                    text="Comparte tu tienda en Instagram para recibir el primero."
                  />
                </div>
              )}
            </GroupedSection>
          </div>
        </>
      )}
    </>
  );
}
