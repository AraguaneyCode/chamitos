import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft, Copy, MessageCircle, Minus, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { newOrdersQuery } from "@/components/admin/AdminShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { formatDateTime } from "@/components/admin/format";
import {
  buttonPlain,
  EmptyState,
  FormRow,
  GroupedSection,
  inputClass,
  textareaClass,
} from "@/components/admin/Grouped";
import { SaveBar } from "@/components/admin/SaveBar";
import { STATUS_LABEL } from "@/components/admin/status";
import { StatusPill } from "@/components/admin/StatusPill";
import { getOrderFn, setStatusFn, updateOrderFn } from "@/server/fns/admin-orders";
import { centsToInput, formatMoney, parseMoneyInput } from "@/shared/money";
import { normalizeVePhone } from "@/shared/phone";
import {
  ORDER_STATUSES,
  type AdminOrderDetail,
  type OrderEventView,
  type OrderStatus,
} from "@/shared/types";
import { waLink } from "@/shared/whatsapp";

export const Route = createFileRoute("/admin/_authed/pedidos/$number")({
  component: OrderDetail,
});

const orderKey = (n: number) => ["admin", "order", n] as const;

function OrderDetail() {
  const number = Number(Route.useParams().number);
  const { data: order, isPending } = useQuery({
    queryKey: orderKey(number),
    queryFn: () => getOrderFn({ data: { number } }),
  });
  if (isPending) return <div className="h-96 animate-pulse rounded-xl bg-a-grouped" />;
  if (!order) return <EmptyState title="Pedido no encontrado" />;
  return <OrderView key={order.number + order.events.length} order={order} />;
}

type Draft = { qty: Record<number, number>; removed: number[]; shipping: string; note: string };
const initialDraft = (o: AdminOrderDetail): Draft => ({
  qty: Object.fromEntries(o.items.map((i) => [i.id, i.qty])),
  removed: [],
  shipping: centsToInput(o.shippingCents),
  note: o.internalNote ?? "",
});

function OrderView({ order }: { order: AdminOrderDetail }) {
  const qc = useQueryClient();
  const [draft, setDraft] = useState<Draft>(() => initialDraft(order));
  const [confirmCancel, setConfirmCancel] = useState(false);
  useEffect(() => setDraft(initialDraft(order)), [order]);

  const onSaved = (o: AdminOrderDetail | null) => {
    if (o) qc.setQueryData(orderKey(o.number), o);
    void qc.invalidateQueries({ queryKey: ["admin", "orders"] });
    void qc.invalidateQueries({ queryKey: newOrdersQuery.queryKey });
  };
  const status = useMutation({
    mutationFn: (s: OrderStatus) => setStatusFn({ data: { number: order.number, status: s } }),
    onSuccess: (o, s) => {
      onSaved(o);
      toast.success(`Pedido marcado como ${STATUS_LABEL[s].toLowerCase()}`);
    },
    onError: () => toast.error("No se pudo cambiar el estado"),
  });

  const shippingCents = parseMoneyInput(draft.shipping);
  const liveItems = order.items
    .filter((i) => !draft.removed.includes(i.id))
    .map((i) => ({ ...i, qty: draft.qty[i.id] ?? i.qty }));
  const subtotal = liveItems.reduce((a, i) => a + i.unitPriceCents * i.qty, 0);
  const dirty =
    draft.removed.length > 0 ||
    order.items.some((i) => (draft.qty[i.id] ?? i.qty) !== i.qty) ||
    draft.shipping !== centsToInput(order.shippingCents) ||
    draft.note !== (order.internalNote ?? "");

  const save = useMutation({
    mutationFn: () =>
      updateOrderFn({
        data: {
          number: order.number,
          ...(shippingCents !== undefined && shippingCents !== order.shippingCents
            ? { shippingCents }
            : {}),
          items: liveItems
            .filter((i) => i.qty !== order.items.find((o) => o.id === i.id)?.qty)
            .map((i) => ({ id: i.id, qty: i.qty })),
          removeItemIds: draft.removed,
          internalNote: draft.note,
        },
      }),
    onSuccess: (o) => {
      onSaved(o);
      toast.success("Pedido actualizado");
    },
    onError: (e) =>
      toast.error(
        e instanceof Error && e.message === "LAST_ITEM"
          ? "El pedido debe tener al menos un producto"
          : "No se pudo guardar",
      ),
  });

  const customerWa = normalizeVePhone(order.customerPhone);
  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(order.whatsappText);
      toast.success("Mensaje copiado");
    } catch {
      toast.error("No se pudo copiar");
    }
  };
  const place = [order.state, order.city].filter(Boolean).join(", ");

  return (
    <div>
      <Link
        to="/admin/pedidos"
        search={(p: object) => p}
        className={`${buttonPlain} -ml-3 mb-2 lg:hidden`}
      >
        <ChevronLeft className="h-5 w-5" /> Pedidos
      </Link>
      <header className="mb-6 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight">Pedido #{order.number}</h1>
          <p className="mt-1 flex items-center gap-2 text-[15px] text-a-secondary">
            {formatDateTime(order.createdAt)} <StatusPill status={order.status} />
          </p>
        </div>
        <div className="flex gap-1">
          {customerWa && (
            <a
              href={waLink(
                customerWa,
                `Hola ${order.customerName.split(" ")[0]}, te escribimos por tu pedido #${order.number}.`,
              )}
              target="_blank"
              rel="noreferrer"
              className={buttonPlain}
            >
              <MessageCircle className="h-4 w-4" /> Abrir chat
            </a>
          )}
          <button onClick={copyMessage} className={buttonPlain}>
            <Copy className="h-4 w-4" /> Copiar mensaje
          </button>
        </div>
      </header>

      <GroupedSection title="Estado">
        <FormRow label="Estado del pedido" htmlFor="status">
          <select
            id="status"
            value={order.status}
            disabled={status.isPending}
            onChange={(e) => {
              const s = e.target.value as OrderStatus;
              if (s === "cancelado") setConfirmCancel(true);
              else status.mutate(s);
            }}
            className="w-full rounded-lg bg-a-fill px-3 py-2 text-base md:text-[15px]"
          >
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
        </FormRow>
      </GroupedSection>
      <ConfirmDialog
        open={confirmCancel}
        onOpenChange={setConfirmCancel}
        title={`¿Cancelar el pedido #${order.number}?`}
        description="El pedido dejará de contar en las ventas. Puedes volver a cambiar el estado después."
        confirmLabel="Cancelar pedido"
        cancelLabel="Mantener pedido"
        onConfirm={() => status.mutate("cancelado")}
      />

      <GroupedSection
        title="Productos"
        footer="Ajusta cantidades o quita productos según lo acordado con el cliente."
      >
        {order.items.map((i) => {
          const removed = draft.removed.includes(i.id);
          const qty = draft.qty[i.id] ?? i.qty;
          return (
            <div
              key={i.id}
              className={`flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5 ${removed ? "opacity-40" : ""}`}
            >
              <div className="min-w-0 basis-full sm:flex-1 sm:basis-auto">
                <p className={`text-[15px] sm:truncate ${removed ? "line-through" : ""}`}>
                  {i.name}
                </p>
                <p className="text-[13px] text-a-secondary">
                  Talla {i.size} · {formatMoney(i.unitPriceCents)}
                </p>
              </div>
              {!removed && (
                <div className="flex items-center rounded-lg bg-a-fill">
                  <button
                    aria-label="Menos"
                    disabled={qty <= 1}
                    onClick={() => setDraft((d) => ({ ...d, qty: { ...d.qty, [i.id]: qty - 1 } }))}
                    className="grid h-9 w-9 place-items-center disabled:opacity-30"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-7 text-center text-[15px] tabular-nums">{qty}</span>
                  <button
                    aria-label="Más"
                    onClick={() =>
                      setDraft((d) => ({ ...d, qty: { ...d.qty, [i.id]: Math.min(99, qty + 1) } }))
                    }
                    className="grid h-9 w-9 place-items-center"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <span className="ml-auto w-20 text-right text-[15px] tabular-nums">
                {removed ? "—" : formatMoney(i.unitPriceCents * qty)}
              </span>
              <button
                aria-label={removed ? "Restaurar producto" : "Quitar producto"}
                onClick={() =>
                  setDraft((d) => ({
                    ...d,
                    removed: removed ? d.removed.filter((x) => x !== i.id) : [...d.removed, i.id],
                  }))
                }
                className="grid h-11 w-11 place-items-center rounded-full text-a-secondary hover:bg-a-fill"
              >
                {removed ? <Plus className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
              </button>
            </div>
          );
        })}
      </GroupedSection>

      <GroupedSection title="Totales">
        <FormRow label="Subtotal">
          <p className="text-right text-[15px] tabular-nums">{formatMoney(subtotal)}</p>
        </FormRow>
        <FormRow
          label="Envío"
          htmlFor="shipping"
          error={
            shippingCents === undefined ? "Escribe un monto válido, por ejemplo 3,50" : undefined
          }
        >
          <input
            id="shipping"
            inputMode="decimal"
            value={draft.shipping}
            onChange={(e) => setDraft((d) => ({ ...d, shipping: e.target.value }))}
            placeholder="a convenir"
            aria-invalid={shippingCents === undefined}
            className={`${inputClass} text-right tabular-nums`}
          />
        </FormRow>
        <FormRow label={<span className="font-semibold">Total</span>}>
          <p className="text-right text-[17px] font-semibold tabular-nums">
            {formatMoney(subtotal + (shippingCents ?? 0))}
          </p>
        </FormRow>
      </GroupedSection>

      <GroupedSection title="Cliente">
        <Info label="Nombre" value={order.customerName} />
        <Info label="Teléfono" value={order.customerPhone} />
        <Info label="Cédula" value={order.idNumber} />
        <Info label="Nota del cliente" value={order.customerNote} />
      </GroupedSection>

      <GroupedSection title="Entrega y pago">
        <Info label="Entrega" value={order.deliveryMethodName} />
        <Info label="Estado y ciudad" value={place || null} />
        <Info
          label="Dirección"
          value={
            order.address
              ? `${order.address}${order.reference ? ` (${order.reference})` : ""}`
              : null
          }
        />
        <Info label="Oficina" value={order.agencyOffice} />
        <Info label="Pago" value={order.paymentMethodName} />
      </GroupedSection>

      <GroupedSection title="Nota interna" footer="Solo la ve el equipo.">
        <div className="p-3">
          <textarea
            aria-label="Nota interna"
            rows={3}
            value={draft.note}
            onChange={(e) => setDraft((d) => ({ ...d, note: e.target.value }))}
            className={textareaClass}
            placeholder="Ej.: pagó por Zelle, referencia 1234"
          />
        </div>
      </GroupedSection>

      {order.events.length > 0 && (
        <GroupedSection title="Historial">
          {order.events
            .slice()
            .reverse()
            .map((e) => (
              <div key={e.id} className="px-4 py-2.5">
                <p className="text-[15px]">{describeEvent(e)}</p>
                <p className="text-[13px] text-a-secondary">
                  {formatDateTime(e.at)}
                  {e.adminName ? ` · ${e.adminName}` : ""}
                </p>
              </div>
            ))}
        </GroupedSection>
      )}

      <SaveBar
        dirty={dirty}
        saving={save.isPending}
        onSave={() => shippingCents !== undefined && save.mutate()}
        onDiscard={() => setDraft(initialDraft(order))}
      />
    </div>
  );
}

function Info({ label, value }: { label: string; value: string | null }) {
  if (!value) return null;
  return (
    <div className="flex gap-4 px-4 py-2.5">
      <span className="w-36 shrink-0 text-[15px] text-a-secondary">{label}</span>
      <span className="min-w-0 flex-1 whitespace-pre-line break-words text-[15px]">{value}</span>
    </div>
  );
}

function describeEvent(e: OrderEventView): string {
  const d = e.data;
  if (e.type === "status")
    return `Estado: ${STATUS_LABEL[d["from"] as OrderStatus]} → ${STATUS_LABEL[d["to"] as OrderStatus]}`;
  if (e.type === "shipping") {
    const fmt = (v: unknown) => (typeof v === "number" ? formatMoney(v) : "a convenir");
    return `Envío: ${fmt(d["before"])} → ${fmt(d["after"])}`;
  }
  if (e.type === "items") {
    return `Productos modificados · total ${formatMoney(Number(d["totalBefore"]))} → ${formatMoney(Number(d["totalAfter"]))}`;
  }
  return "Nota interna actualizada";
}
