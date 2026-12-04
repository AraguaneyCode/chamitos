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
  EmptyState,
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
  deleteReviewFn,
  listReviewsFn,
  reorderReviewsFn,
  saveReviewFn,
} from "@/server/fns/admin-content";
import type { ReviewInput } from "@/shared/product";

export const Route = createFileRoute("/admin/_authed/sitio/resenas")({
  component: Reviews,
});

type Review = Awaited<ReturnType<typeof listReviewsFn>>[number];
const KEY = ["admin", "reviews"] as const;

function Reviews() {
  const qc = useQueryClient();
  const { data } = useQuery({ queryKey: KEY, queryFn: () => listReviewsFn() });
  const [editing, setEditing] = useState<Review | "new" | null>(null);
  const reorder = useMutation({
    mutationFn: (ids: number[]) => reorderReviewsFn({ data: { ids } }),
    onSettled: () => void qc.invalidateQueries({ queryKey: ["shell"] }),
  });
  return (
    <>
      <PageHeader
        title="Reseñas"
        subtitle="Lo que dicen tus clientes, en el carrusel del inicio."
        actions={
          <button onClick={() => setEditing("new")} className={buttonPrimary}>
            <Plus className="h-4 w-4" /> Nueva
          </button>
        }
      />
      {data && !data.length && (
        <EmptyState title="Sin reseñas" text="Agrega las opiniones que te envían tus clientes." />
      )}
      {data && data.length > 0 && (
        <div className="divide-y divide-a-separator overflow-hidden rounded-xl bg-a-grouped">
          <SortableList
            items={data}
            getId={(r) => r.id}
            onReorder={(next) => {
              qc.setQueryData(KEY, next);
              reorder.mutate(next.map((r) => r.id));
            }}
            renderItem={(r) => (
              <button
                onClick={() => setEditing(r)}
                className="flex w-full items-center gap-3 py-2.5 pr-3 text-left active:bg-a-fill"
              >
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[15px]">“{r.quote}”</span>
                  <span className="text-[13px] text-a-secondary">
                    {r.author}
                    {r.role && ` · ${r.role}`}
                    {!r.active && " · oculta"}
                  </span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-a-secondary" />
              </button>
            )}
          />
        </div>
      )}
      {editing && (
        <ReviewDialog
          review={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  );
}

function ReviewDialog({ review, onClose }: { review: Review | null; onClose: () => void }) {
  const qc = useQueryClient();
  const [form, setForm] = useState<ReviewInput>({
    ...(review ? { id: review.id } : {}),
    quote: review?.quote ?? "",
    author: review?.author ?? "",
    role: review?.role ?? "",
    active: review?.active ?? true,
  });
  const done = (msg: string) => {
    void qc.invalidateQueries({ queryKey: KEY });
    void qc.invalidateQueries({ queryKey: ["shell"] });
    toast.success(msg);
    onClose();
  };
  const save = useMutation({
    mutationFn: () => saveReviewFn({ data: form }),
    onSuccess: () => done("Reseña guardada"),
    onError: () => toast.error("No se pudo guardar"),
  });
  const del = useMutation({
    mutationFn: () => deleteReviewFn({ data: { id: review!.id } }),
    onSuccess: () => done("Reseña eliminada"),
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="admin max-w-lg rounded-2xl border-0 bg-a-bg text-a-label">
        <DialogHeader>
          <DialogTitle className="text-[17px]">
            {review ? "Editar reseña" : "Nueva reseña"}
          </DialogTitle>
        </DialogHeader>
        <GroupedSection className="mb-0">
          <TextAreaField
            label="Reseña"
            rows={4}
            value={form.quote}
            onChange={(v) => setForm({ ...form, quote: v })}
          />
          <TextField
            label="Nombre"
            value={form.author}
            onChange={(v) => setForm({ ...form, author: v })}
            placeholder="María G."
          />
          <TextField
            label="Descripción"
            value={form.role}
            onChange={(v) => setForm({ ...form, role: v })}
            placeholder="Mamá de dos"
          />
          <SwitchField
            label="Visible"
            checked={form.active}
            onChange={(v) => setForm({ ...form, active: v })}
          />
        </GroupedSection>
        <DialogFooter className="flex-row justify-between gap-2 sm:justify-between">
          {review ? (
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
              disabled={!form.quote.trim() || !form.author.trim() || save.isPending}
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
