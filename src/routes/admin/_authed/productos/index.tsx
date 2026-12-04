import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Plus, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { buttonPrimary, EmptyState, PageHeader, Toggle } from "@/components/admin/Grouped";
import { SortableList } from "@/components/admin/SortableList";
import { listProductsFn, listTaxonsFn, reorderProductsFn } from "@/server/fns/admin-catalog";
import { formatMoney } from "@/shared/money";
import type { AdminProduct } from "@/shared/types";

export const Route = createFileRoute("/admin/_authed/productos/")({
  component: Products,
});

function Chip({ p }: { p: AdminProduct }) {
  if (p.archivedAt)
    return (
      <span className="rounded-full bg-a-fill px-2 py-0.5 text-[12px] font-semibold text-a-secondary">
        Archivado
      </span>
    );
  if (!p.isActive)
    return (
      <span className="rounded-full bg-a-fill px-2 py-0.5 text-[12px] font-semibold text-a-secondary">
        Borrador
      </span>
    );
  if (p.soldOut)
    return (
      <span className="rounded-full bg-a-orange/12 px-2 py-0.5 text-[12px] font-semibold text-a-orange">
        Agotado
      </span>
    );
  return (
    <span className="rounded-full bg-a-green/12 px-2 py-0.5 text-[12px] font-semibold text-a-green">
      Publicado
    </span>
  );
}

function Row({ p }: { p: AdminProduct }) {
  return (
    <Link
      to="/admin/productos/$id"
      params={{ id: String(p.id) }}
      className="flex items-center gap-3 py-2 pr-3 active:bg-a-fill"
    >
      {p.images[0] ? (
        <img src={p.images[0].url} alt="" className="h-12 w-12 shrink-0 rounded-lg object-cover" />
      ) : (
        <div className="h-12 w-12 shrink-0 rounded-lg bg-a-fill" />
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px]">{p.name}</p>
        <p className="text-[13px] text-a-secondary">
          {p.categoryName} · {formatMoney(p.priceCents)}
          {p.compareAtCents && (
            <span className="ml-1 line-through">{formatMoney(p.compareAtCents)}</span>
          )}
        </p>
      </div>
      <Chip p={p} />
      <ChevronRight className="h-4 w-4 shrink-0 text-a-secondary" />
    </Link>
  );
}

function Products() {
  const qc = useQueryClient();
  const [q, setQ] = useState("");
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [archived, setArchived] = useState(false);
  const filters = {
    ...(q.trim() ? { q: q.trim() } : {}),
    ...(categoryId ? { categoryId } : {}),
    includeArchived: archived,
  };
  const key = ["admin", "products", filters] as const;
  const { data, isPending } = useQuery({
    queryKey: key,
    queryFn: () => listProductsFn({ data: filters }),
    placeholderData: keepPreviousData,
  });
  const cats = useQuery({
    queryKey: ["admin", "taxons", "categories"],
    queryFn: () => listTaxonsFn({ data: { kind: "categories" } }),
  });
  const reorder = useMutation({
    mutationFn: (ids: number[]) => reorderProductsFn({ data: { ids } }),
    onError: () => {
      toast.error("No se pudo guardar el orden");
      void qc.invalidateQueries({ queryKey: ["admin", "products"] });
    },
  });
  const canReorder = !q.trim() && !categoryId && !archived;

  return (
    <>
      <PageHeader
        title="Productos"
        subtitle={
          data ? `${data.length} ${data.length === 1 ? "producto" : "productos"}` : undefined
        }
        actions={
          <Link to="/admin/productos/$id" params={{ id: "nuevo" }} className={buttonPrimary}>
            <Plus className="h-4 w-4" /> Nuevo
          </Link>
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <label className="flex min-h-11 min-w-56 flex-1 items-center gap-2 rounded-xl bg-a-fill px-3">
          <Search className="h-4 w-4 text-a-secondary" />
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar productos"
            aria-label="Buscar productos"
            className="min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-a-secondary md:text-[15px]"
          />
        </label>
        <select
          aria-label="Filtrar por categoría"
          value={categoryId ?? ""}
          onChange={(e) => setCategoryId(e.target.value ? Number(e.target.value) : undefined)}
          className="min-h-11 rounded-xl bg-a-grouped px-3 text-base md:text-[15px]"
        >
          <option value="">Todas las categorías</option>
          {cats.data?.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-[15px]">
          <Toggle checked={archived} onChange={setArchived} label="Mostrar archivados" />
          Archivados
        </label>
      </div>
      {isPending ? (
        <div className="h-64 animate-pulse rounded-xl bg-a-grouped" />
      ) : !data?.length ? (
        <EmptyState
          title={q || categoryId ? "Sin resultados" : "Aún no hay productos"}
          text={
            q || categoryId
              ? "Prueba con otra búsqueda."
              : "Crea tu primer producto para mostrarlo en la tienda."
          }
        />
      ) : canReorder ? (
        <>
          <div className="divide-y divide-a-separator overflow-hidden rounded-xl bg-a-grouped">
            <SortableList
              items={data}
              getId={(p) => p.id}
              onReorder={(next) => {
                qc.setQueryData(key, next);
                reorder.mutate(next.map((p) => p.id));
              }}
              renderItem={(p) => <Row p={p} />}
            />
          </div>
          <p className="mt-1.5 px-4 text-[13px] text-a-secondary">
            Arrastra para cambiar el orden en que aparecen en la tienda.
          </p>
        </>
      ) : (
        <div className="divide-y divide-a-separator overflow-hidden rounded-xl bg-a-grouped">
          {data.map((p) => (
            <div key={p.id} className="pl-4">
              <Row p={p} />
            </div>
          ))}
        </div>
      )}
    </>
  );
}
