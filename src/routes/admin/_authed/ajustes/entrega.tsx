import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { SwitchField, TextAreaField, TextField } from "@/components/admin/fields";
import {
  buttonDestructive,
  buttonPlain,
  buttonPrimary,
  FormRow,
  GroupedSection,
  inputClass,
  PageHeader,
} from "@/components/admin/Grouped";
import { SortableList } from "@/components/admin/SortableList";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  deleteDeliveryFn,
  listDeliveryFn,
  reorderDeliveryFn,
  saveDeliveryFn,
} from "@/server/fns/admin-methods";
import { centsToInput, formatMoney, parseMoneyInput } from "@/shared/money";
import type { DeliveryMethodInput } from "@/shared/product";

export const Route = createFileRoute("/admin/_authed/ajustes/entrega")({
  component: Delivery,
});

type Method = Awaited<ReturnType<typeof listDeliveryFn>>[number];
const KEY = ["admin", "delivery"] as const;

const asks = (m: Method) =>
  [
    m.asksLocation && "estado y ciudad",
    m.asksAddress && "dirección",
    m.asksIdNumber && "cédula",
    m.asksAgencyOffice && "oficina",
  ]
    .filter(Boolean)
    .join(", ");

function Delivery() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: KEY, queryFn: () => listDeliveryFn() });
  const [editing, setEditing] = useState<Method | "new" | null>(null);
  const reorder = useMutation({
    mutationFn: (ids: number[]) => reorderDeliveryFn({ data: { ids } }),
    onSettled: () => void qc.invalidateQueries({ queryKey: ["shell"] }),
  });
  return (
    <>
      <PageHeader
        title="Entrega"
        subtitle="Las opciones que el cliente elige al finalizar su pedido."
        actions={
          <button onClick={() => setEditing("new")} className={buttonPrimary}>
            <Plus className="h-4 w-4" /> Nueva
          </button>
        }
      />
      {data && (
        <div className="divide-y divide-a-separator overflow-hidden rounded-xl bg-a-grouped">
          <SortableList
            items={data}
            getId={(m) => m.id}
            onReorder={(next) => {
              qc.setQueryData(KEY, next);
              reorder.mutate(next.map((m) => m.id));
            }}
            renderItem={(m) => (
              <button
                onClick={() => setEditing(m)}
                className="flex w-full items-center gap-3 py-2.5 pr-3 text-left active:bg-a-fill"
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px]">{m.name}</span>
                  <span className="text-[13px] text-a-secondary">
                    {m.costCents === null
                      ? "a convenir"
                      : m.costCents === 0
                        ? "gratis"
                        : formatMoney(m.costCents)}
                    {asks(m) && ` · pide ${asks(m)}`}
                    {!m.active && " · desactivada"}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-a-secondary" />
              </button>
            )}
          />
        </div>
      )}
      <p className="mt-1.5 px-4 text-[13px] text-a-secondary">
        Arrastra para cambiar el orden en el checkout.
      </p>
      {editing && (
        <MethodDialog
          method={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function MethodDialog({ method, onClose }: { method: Method | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<DeliveryMethodInput>({
    ...(method ? { id: method.id } : {}),
    name: method?.name ?? "",
    description: method?.description ?? "",
    costCents: method?.costCents ?? null,
    asksLocation: method?.asksLocation ?? true,
    asksAddress: method?.asksAddress ?? false,
    asksIdNumber: method?.asksIdNumber ?? false,
    asksAgencyOffice: method?.asksAgencyOffice ?? false,
    active: method?.active ?? true,
  });
  const [cost, setCost] = useState(centsToInput(method?.costCents ?? null));
  const costCents = parseMoneyInput(cost);
  const done = (msg: string) => {
    void qc.invalidateQueries({ queryKey: KEY });
    void qc.invalidateQueries({ queryKey: ["shell"] });
    toast.success(msg);
    onClose();
  };
  const save = useMutation({
    mutationFn: () => saveDeliveryFn({ data: { ...form, costCents: costCents ?? null } }),
    onSuccess: () => done("Guardado"),
    onError: () => toast.error("No se pudo guardar"),
  });
  const del = useMutation({
    mutationFn: () => deleteDeliveryFn({ data: { id: method!.id } }),
    onSuccess: (r) =>
      r.ok
        ? done("Eliminada")
        : toast.error("Esta opción ya se usó en pedidos. Desactívala para ocultarla del checkout."),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="admin max-h-[90dvh] max-w-lg overflow-y-auto rounded-2xl border-0 bg-a-bg text-a-label">
        <DialogHeader>
          <DialogTitle className="text-[17px]">
            {method ? "Editar opción de entrega" : "Nueva opción de entrega"}
          </DialogTitle>
        </DialogHeader>
        <GroupedSection className="mb-2">
          <TextField
            label="Nombre"
            value={form.name}
            onChange={(v) => setForm({ ...form, name: v })}
            placeholder="Delivery en Valencia"
          />
          <TextAreaField
            label="Descripción"
            rows={2}
            value={form.description}
            onChange={(v) => setForm({ ...form, description: v })}
          />
          <FormRow
            label="Costo (USD)"
            htmlFor="cost"
            hint="Vacío = a convenir por WhatsApp. 0 = gratis."
            error={costCents === undefined ? "Monto inválido" : undefined}
          >
            <input
              id="cost"
              inputMode="decimal"
              value={cost}
              onChange={(e) => setCost(e.target.value)}
              placeholder="a convenir"
              className={`${inputClass} tabular-nums`}
            />
          </FormRow>
        </GroupedSection>
        <GroupedSection title="Datos que se piden al cliente" className="mb-2">
          <SwitchField
            label="Estado y ciudad"
            checked={form.asksLocation}
            onChange={(v) => setForm({ ...form, asksLocation: v })}
          />
          <SwitchField
            label="Dirección"
            checked={form.asksAddress}
            onChange={(v) => setForm({ ...form, asksAddress: v })}
            hint="Incluye un punto de referencia opcional."
          />
          <SwitchField
            label="Cédula"
            checked={form.asksIdNumber}
            onChange={(v) => setForm({ ...form, asksIdNumber: v })}
          />
          <SwitchField
            label="Oficina de la agencia"
            checked={form.asksAgencyOffice}
            onChange={(v) => setForm({ ...form, asksAgencyOffice: v })}
            hint="Para envíos por MRW, Zoom o Tealca."
          />
        </GroupedSection>
        <GroupedSection className="mb-0">
          <SwitchField
            label="Activa"
            checked={form.active}
            onChange={(v) => setForm({ ...form, active: v })}
          />
        </GroupedSection>
        <DialogFooter className="flex-row justify-between gap-2 sm:justify-between">
          {method ? (
            <button onClick={() => del.mutate()} className={buttonDestructive}>
              Eliminar
            </button>
          ) : (
            <span />
          )}
          <div className="flex gap-2">
            <button onClick={onClose} className={buttonPlain}>
              Cancelar
            </button>
            <button
              onClick={() => save.mutate()}
              disabled={!form.name.trim() || costCents === undefined || save.isPending}
              className={buttonPrimary}
            >
              Guardar
            </button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
