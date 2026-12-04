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
  GroupedSection,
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
  deletePaymentFn,
  listPaymentFn,
  reorderPaymentFn,
  savePaymentFn,
} from "@/server/fns/admin-methods";
import type { PaymentMethodInput } from "@/shared/product";

export const Route = createFileRoute("/admin/_authed/ajustes/pago")({
  component: Payment,
});

type Method = Awaited<ReturnType<typeof listPaymentFn>>[number];
const KEY = ["admin", "payment"] as const;

function Payment() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: KEY, queryFn: () => listPaymentFn() });
  const [editing, setEditing] = useState<Method | "new" | null>(null);
  const reorder = useMutation({
    mutationFn: (ids: number[]) => reorderPaymentFn({ data: { ids } }),
    onSettled: () => void qc.invalidateQueries({ queryKey: ["shell"] }),
  });
  return (
    <>
      <PageHeader
        title="Pago"
        subtitle="Formas de pago que el cliente elige. Las instrucciones aparecen en el mensaje y en la confirmación."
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
                  <span className="line-clamp-1 text-[13px] text-a-secondary">
                    {!m.active && "Desactivada · "}
                    {m.instructions || "Sin instrucciones"}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-a-secondary" />
              </button>
            )}
          />
        </div>
      )}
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
  const [form, setForm] = useState<PaymentMethodInput>({
    ...(method ? { id: method.id } : {}),
    name: method?.name ?? "",
    instructions: method?.instructions ?? "",
    active: method?.active ?? true,
  });
  const done = (msg: string) => {
    void qc.invalidateQueries({ queryKey: KEY });
    void qc.invalidateQueries({ queryKey: ["shell"] });
    toast.success(msg);
    onClose();
  };
  const save = useMutation({
    mutationFn: () => savePaymentFn({ data: form }),
    onSuccess: () => done("Guardado"),
    onError: () => toast.error("No se pudo guardar"),
  });
  const del = useMutation({
    mutationFn: () => deletePaymentFn({ data: { id: method!.id } }),
    onSuccess: (r) =>
      r.ok
        ? done("Eliminada")
        : toast.error(
            "Esta forma de pago ya se usó en pedidos. Desactívala para ocultarla del checkout.",
          ),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="admin max-w-lg rounded-2xl border-0 bg-a-bg text-a-label">
        <DialogHeader>
          <DialogTitle className="text-[17px]">
            {method ? "Editar forma de pago" : "Nueva forma de pago"}
          </DialogTitle>
        </DialogHeader>
        <GroupedSection
          className="mb-0"
          footer="Ej.: banco, teléfono y cédula para Pago Móvil, o el correo de Zelle."
        >
          <TextField
            label="Nombre"
            value={form.name}
            onChange={(v) => setForm({ ...form, name: v })}
            placeholder="Pago Móvil"
          />
          <TextAreaField
            label="Instrucciones"
            rows={4}
            value={form.instructions}
            onChange={(v) => setForm({ ...form, instructions: v })}
          />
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
              disabled={!form.name.trim() || save.isPending}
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
