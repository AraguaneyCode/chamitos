import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ChevronRight, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  buttonDestructive,
  buttonPlain,
  buttonPrimary,
  FormRow,
  GroupedSection,
  inputClass,
  PageHeader,
  Toggle,
} from "@/components/admin/Grouped";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { SortableList } from "@/components/admin/SortableList";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  deleteTaxonFn,
  listTaxonsFn,
  reorderTaxonsFn,
  saveTaxonFn,
} from "@/server/fns/admin-catalog";
import type { TaxonInput } from "@/shared/product";

export const Route = createFileRoute("/admin/_authed/catalogo")({
  component: Catalog,
});

type Kind = "categories" | "ageGroups";
type Taxon = Awaited<ReturnType<typeof listTaxonsFn>>[number];
const LABEL = {
  categories: { one: "categoría", title: "Categorías" },
  ageGroups: { one: "edad", title: "Edades" },
} as const;

function Catalog() {
  return (
    <>
      <PageHeader
        title="Categorías y edades"
        subtitle="Organizan la tienda y los filtros. Arrastra para cambiar el orden."
      />
      <TaxonList kind="categories" />
      <TaxonList kind="ageGroups" />
    </>
  );
}

function TaxonList({ kind }: { kind: Kind }) {
  const qc = useQueryClient();
  const key = ["admin", "taxons", kind] as const;
  const { data } = useQuery({ queryKey: key, queryFn: () => listTaxonsFn({ data: { kind } }) });
  const [editing, setEditing] = useState<Taxon | "new" | null>(null);
  const reorder = useMutation({
    mutationFn: (ids: number[]) => reorderTaxonsFn({ data: { kind, ids } }),
    onError: () => {
      toast.error("No se pudo guardar el orden");
      void qc.invalidateQueries({ queryKey: key });
    },
  });
  return (
    <GroupedSection
      title={LABEL[kind].title}
      footer={
        <button onClick={() => setEditing("new")} className={`${buttonPlain} -ml-3`}>
          <Plus className="h-4 w-4" /> Agregar {LABEL[kind].one}
        </button>
      }
    >
      {data && (
        <SortableList
          items={data}
          getId={(x) => x.id}
          onReorder={(next) => {
            qc.setQueryData(key, next);
            reorder.mutate(next.map((x) => x.id));
          }}
          renderItem={(x) => (
            <button
              onClick={() => setEditing(x)}
              className="flex w-full items-center gap-3 py-2 pr-3 text-left active:bg-a-fill"
            >
              {x.imageUrl ? (
                <img src={x.imageUrl} alt="" className="h-10 w-10 rounded-lg object-cover" />
              ) : (
                <div className="h-10 w-10 rounded-lg bg-a-fill" />
              )}
              <span className="flex-1">
                <span className="block text-[15px]">{x.name}</span>
                <span className="text-[13px] text-a-secondary">
                  {x.productCount} {x.productCount === 1 ? "producto" : "productos"}
                  {!x.active && " · oculta"}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 text-a-secondary" />
            </button>
          )}
        />
      )}
      {editing && (
        <TaxonDialog
          kind={kind}
          taxon={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
    </GroupedSection>
  );
}

function TaxonDialog({
  kind,
  taxon,
  onClose,
}: {
  kind: Kind;
  taxon: Taxon | null;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [form, setForm] = useState<TaxonInput>({
    ...(taxon ? { id: taxon.id } : {}),
    name: taxon?.name ?? "",
    imageUrl: taxon?.imageUrl ?? null,
    imageKey: taxon?.imageKey ?? null,
    active: taxon?.active ?? true,
  });
  const done = (msg: string) => {
    void qc.invalidateQueries({ queryKey: ["admin", "taxons"] });
    toast.success(msg);
    onClose();
  };
  const save = useMutation({
    mutationFn: () => saveTaxonFn({ data: { kind, taxon: form } }),
    onSuccess: () => done("Guardado"),
    onError: () => toast.error("No se pudo guardar"),
  });
  const del = useMutation({
    mutationFn: () => deleteTaxonFn({ data: { kind, id: taxon!.id } }),
    onSuccess: (r) => {
      if (r.ok) done("Eliminado");
      else
        toast.error(
          `No se puede eliminar: ${r.count} ${r.count === 1 ? "producto la usa" : "productos la usan"}. Muévelos a otra ${LABEL[kind].one} u ocúltala.`,
        );
    },
  });
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="admin max-w-md rounded-2xl border-0 bg-a-bg text-a-label">
        <DialogHeader>
          <DialogTitle className="text-[17px]">
            {taxon ? `Editar ${LABEL[kind].one}` : `Nueva ${LABEL[kind].one}`}
          </DialogTitle>
          <DialogDescription className="text-[13px] text-a-secondary">
            {kind === "ageGroups"
              ? "La foto aparece en «Compra por edad» del inicio."
              : "Se muestra como filtro en la tienda."}
          </DialogDescription>
        </DialogHeader>
        <GroupedSection className="mb-0">
          <FormRow label="Nombre" htmlFor="tx-name">
            <input
              id="tx-name"
              autoFocus
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className={inputClass}
            />
          </FormRow>
          <FormRow label="Visible" htmlFor="tx-active">
            <div className="flex justify-end">
              <Toggle
                id="tx-active"
                checked={form.active}
                onChange={(v) => setForm({ ...form, active: v })}
                label="Visible"
              />
            </div>
          </FormRow>
          <ImageUploader
            folder="categories"
            value={
              form.imageUrl
                ? [{ url: form.imageUrl, ...(form.imageKey ? { key: form.imageKey } : {}) }]
                : []
            }
            onChange={(v) =>
              setForm({ ...form, imageUrl: v[0]?.url ?? null, imageKey: v[0]?.key ?? null })
            }
          />
        </GroupedSection>
        <DialogFooter className="flex-row justify-between gap-2 sm:justify-between">
          {taxon ? (
            <button
              onClick={() => del.mutate()}
              disabled={del.isPending}
              className={buttonDestructive}
            >
              Eliminar
            </button>
          ) : (
            <span />
          )}
          <button
            onClick={() => save.mutate()}
            disabled={!form.name.trim() || save.isPending}
            className={buttonPrimary}
          >
            {save.isPending ? "Guardando…" : "Guardar"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
