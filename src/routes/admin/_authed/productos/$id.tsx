import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Archive, ArchiveRestore, ChevronLeft, ExternalLink, Plus, X } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  buttonDestructive,
  buttonPlain,
  EmptyState,
  FormRow,
  GroupedSection,
  inputClass,
  PageHeader,
  textareaClass,
  Toggle,
} from "@/components/admin/Grouped";
import { ImageUploader, type UploadedImage } from "@/components/admin/ImageUploader";
import { SaveBar } from "@/components/admin/SaveBar";
import { SortableList } from "@/components/admin/SortableList";
import {
  getProductFn,
  listTaxonsFn,
  saveProductFn,
  setArchivedFn,
} from "@/server/fns/admin-catalog";
import { centsToInput, parseMoneyInput } from "@/shared/money";
import { productInputSchema } from "@/shared/product";
import type { AdminProduct } from "@/shared/types";

export const Route = createFileRoute("/admin/_authed/productos/$id")({
  component: ProductEditorPage,
});

type Form = {
  name: string;
  slug: string;
  description: string;
  price: string;
  compareAt: string;
  categoryId: number;
  ageGroupId: number;
  isActive: boolean;
  isFeatured: boolean;
  isNew: boolean;
  images: UploadedImage[];
  sizes: { label: string; soldOut: boolean }[];
};

const toForm = (p: AdminProduct | null): Form => ({
  name: p?.name ?? "",
  slug: p?.slug ?? "",
  description: p?.description ?? "",
  price: p ? centsToInput(p.priceCents) : "",
  compareAt: centsToInput(p?.compareAtCents ?? null),
  categoryId: p?.categoryId ?? 0,
  ageGroupId: p?.ageGroupId ?? 0,
  isActive: p?.isActive ?? true,
  isFeatured: p?.isFeatured ?? false,
  isNew: p?.isNew ?? true,
  images:
    p?.images.map((i) => ({ url: i.url, ...(i.key ? { key: i.key } : {}), alt: i.alt })) ?? [],
  sizes: p?.sizes ?? [],
});

function ProductEditorPage() {
  const { id } = Route.useParams();
  const isNew = id === "nuevo";
  const { data, isPending } = useQuery({
    queryKey: ["admin", "product", id],
    queryFn: () => getProductFn({ data: { id: Number(id) } }),
    enabled: !isNew,
  });
  if (!isNew && isPending) return <div className="h-96 animate-pulse rounded-xl bg-a-grouped" />;
  if (!isNew && !data) return <EmptyState title="Producto no encontrado" />;
  return <ProductEditor key={id} product={isNew ? null : data!} />;
}

function ProductEditor({ product }: { product: AdminProduct | null }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const initial = useMemo(() => toForm(product), [product]);
  const [form, setForm] = useState<Form>(initial);
  const [newSize, setNewSize] = useState("");
  const [showErrors, setShowErrors] = useState(false);
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));
  const cats = useQuery({
    queryKey: ["admin", "taxons", "categories"],
    queryFn: () => listTaxonsFn({ data: { kind: "categories" } }),
  });
  const ages = useQuery({
    queryKey: ["admin", "taxons", "ageGroups"],
    queryFn: () => listTaxonsFn({ data: { kind: "ageGroups" } }),
  });

  const priceCents = parseMoneyInput(form.price);
  const compareAtCents = parseMoneyInput(form.compareAt);
  const payload = {
    ...(product ? { id: product.id } : {}),
    name: form.name,
    ...(form.slug ? { slug: form.slug } : {}),
    description: form.description,
    priceCents: priceCents ?? 0,
    compareAtCents: compareAtCents ?? null,
    categoryId: form.categoryId,
    ageGroupId: form.ageGroupId,
    isActive: form.isActive,
    isFeatured: form.isFeatured,
    isNew: form.isNew,
    images: form.images.map((i) => ({ url: i.url, key: i.key ?? null, alt: i.alt ?? "" })),
    sizes: form.sizes,
  };
  const parsed = productInputSchema.safeParse(payload);
  const errors = new Map<string, string>();
  if (!parsed.success)
    for (const i of parsed.error.issues) errors.set(String(i.path[0]), i.message);
  if (priceCents === undefined)
    errors.set("priceCents", "Escribe un precio válido, por ejemplo 36,00");
  if (compareAtCents === undefined)
    errors.set("compareAtCents", "Escribe un precio válido o déjalo vacío");
  const err = (k: string) =>
    showErrors ||
    (k !== "name" &&
      k !== "sizes" &&
      k !== "categoryId" &&
      k !== "ageGroupId" &&
      k !== "priceCents")
      ? errors.get(k)
      : undefined;
  const dirty = JSON.stringify(form) !== JSON.stringify(initial);

  const save = useMutation({
    mutationFn: () => saveProductFn({ data: parsed.data! }),
    onSuccess: async (p) => {
      qc.setQueryData(["admin", "product", String(p.id)], p);
      void qc.invalidateQueries({ queryKey: ["admin", "products"] });
      void qc.invalidateQueries({ queryKey: ["admin", "taxons"] });
      toast.success(product ? "Producto guardado" : "Producto creado");
      if (!product)
        await navigate({ to: "/admin/productos/$id", params: { id: String(p.id) }, replace: true });
    },
    onError: () => toast.error("No se pudo guardar el producto"),
  });
  const archive = useMutation({
    mutationFn: (archived: boolean) => setArchivedFn({ data: { id: product!.id, archived } }),
    onSuccess: (_, archived) => {
      void qc.invalidateQueries({ queryKey: ["admin", "product", String(product!.id)] });
      void qc.invalidateQueries({ queryKey: ["admin", "products"] });
      toast.success(archived ? "Producto archivado" : "Producto restaurado");
    },
  });

  const onSave = () => {
    setShowErrors(true);
    if (!parsed.success || errors.size) {
      toast.error("Revisa los campos marcados");
      return;
    }
    save.mutate();
  };
  const addSize = () => {
    const label = newSize.trim();
    if (!label || form.sizes.some((s) => s.label.toLowerCase() === label.toLowerCase())) return;
    set("sizes", [...form.sizes, { label, soldOut: false }]);
    setNewSize("");
  };

  return (
    <>
      <Link to="/admin/productos" className={`${buttonPlain} -ml-3 mb-2`}>
        <ChevronLeft className="h-5 w-5" /> Productos
      </Link>
      <PageHeader
        title={product ? product.name || "Producto" : "Nuevo producto"}
        subtitle={product?.archivedAt ? "Archivado — no aparece en la tienda" : undefined}
        actions={
          product &&
          !product.archivedAt &&
          product.isActive && (
            <a
              href={`/productos/${product.slug}`}
              target="_blank"
              rel="noreferrer"
              className={buttonPlain}
            >
              <ExternalLink className="h-4 w-4" /> Ver en la tienda
            </a>
          )
        }
      />

      <GroupedSection title="Información">
        <FormRow label="Nombre" htmlFor="name" error={err("name")}>
          <input
            id="name"
            value={form.name}
            onChange={(e) => set("name", e.target.value)}
            className={inputClass}
            placeholder="Suéter de punto menta"
            aria-invalid={!!err("name")}
          />
        </FormRow>
        <FormRow label="Descripción" htmlFor="desc" stacked>
          <textarea
            id="desc"
            rows={4}
            value={form.description}
            onChange={(e) => set("description", e.target.value)}
            className={textareaClass}
          />
        </FormRow>
        {product && (
          <FormRow label="Dirección web" htmlFor="slug" hint={`/productos/${form.slug || "…"}`}>
            <input
              id="slug"
              value={form.slug}
              onChange={(e) => set("slug", e.target.value)}
              className={inputClass}
            />
          </FormRow>
        )}
      </GroupedSection>

      <GroupedSection
        title="Precio"
        footer="El precio anterior se muestra tachado y marca el producto como oferta."
      >
        <FormRow label="Precio (USD)" htmlFor="price" error={err("priceCents")}>
          <input
            id="price"
            inputMode="decimal"
            value={form.price}
            onChange={(e) => set("price", e.target.value)}
            placeholder="0,00"
            className={`${inputClass} tabular-nums`}
            aria-invalid={!!err("priceCents")}
          />
        </FormRow>
        <FormRow label="Precio anterior" htmlFor="compare" error={err("compareAtCents")}>
          <input
            id="compare"
            inputMode="decimal"
            value={form.compareAt}
            onChange={(e) => set("compareAt", e.target.value)}
            placeholder="Opcional"
            className={`${inputClass} tabular-nums`}
            aria-invalid={!!err("compareAtCents")}
          />
        </FormRow>
      </GroupedSection>

      <GroupedSection
        title="Fotos"
        footer="La primera foto es la portada. Arrastra para reordenar. Máximo 10."
      >
        <ImageUploader
          folder="products"
          value={form.images}
          max={10}
          withAlt
          onChange={(v) => set("images", v)}
        />
      </GroupedSection>

      <GroupedSection
        title="Tallas"
        footer={
          err("sizes") ??
          "Marca una talla como agotada cuando no tengas existencia; el resto se sigue vendiendo."
        }
      >
        {form.sizes.length > 0 && (
          <SortableList
            items={form.sizes}
            getId={(s) => s.label}
            onReorder={(v) => set("sizes", v)}
            renderItem={(s, i) => (
              <div className="flex min-h-11 items-center gap-3 pr-2">
                <span className="flex-1 text-[15px]">{s.label}</span>
                <span className="text-[13px] text-a-secondary">Agotada</span>
                <Toggle
                  checked={s.soldOut}
                  onChange={(v) =>
                    set(
                      "sizes",
                      form.sizes.map((x, j) => (j === i ? { ...x, soldOut: v } : x)),
                    )
                  }
                  label={`Talla ${s.label} agotada`}
                />
                <button
                  type="button"
                  aria-label={`Quitar talla ${s.label}`}
                  onClick={() =>
                    set(
                      "sizes",
                      form.sizes.filter((_, j) => j !== i),
                    )
                  }
                  className="grid h-11 w-11 place-items-center rounded-full text-a-secondary hover:bg-a-fill"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            )}
          />
        )}
        <div className="flex items-center gap-2 px-4 py-1.5">
          <input
            value={newSize}
            onChange={(e) => setNewSize(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addSize();
              }
            }}
            placeholder="Nueva talla, por ejemplo 2-3A"
            aria-label="Nueva talla"
            className={inputClass}
          />
          <button
            type="button"
            onClick={addSize}
            disabled={!newSize.trim()}
            className={buttonPlain}
          >
            <Plus className="h-4 w-4" /> Agregar
          </button>
        </div>
      </GroupedSection>

      <GroupedSection title="Organización">
        <FormRow label="Categoría" htmlFor="cat" error={err("categoryId")}>
          <select
            id="cat"
            value={form.categoryId}
            onChange={(e) => set("categoryId", Number(e.target.value))}
            className="w-full rounded-lg bg-a-fill px-3 py-2 text-base md:text-[15px]"
          >
            <option value={0} disabled>
              Elegir…
            </option>
            {cats.data?.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </FormRow>
        <FormRow label="Edad" htmlFor="age" error={err("ageGroupId")}>
          <select
            id="age"
            value={form.ageGroupId}
            onChange={(e) => set("ageGroupId", Number(e.target.value))}
            className="w-full rounded-lg bg-a-fill px-3 py-2 text-base md:text-[15px]"
          >
            <option value={0} disabled>
              Elegir…
            </option>
            {ages.data?.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </FormRow>
        <FormRow label="Nuevo" htmlFor="isNew" hint="Aparece en la pestaña «Nuevos».">
          <div className="flex justify-end">
            <Toggle
              id="isNew"
              checked={form.isNew}
              onChange={(v) => set("isNew", v)}
              label="Nuevo"
            />
          </div>
        </FormRow>
        <FormRow
          label="Destacado"
          htmlFor="isFeatured"
          hint="Aparece en «Productos destacados» del inicio."
        >
          <div className="flex justify-end">
            <Toggle
              id="isFeatured"
              checked={form.isFeatured}
              onChange={(v) => set("isFeatured", v)}
              label="Destacado"
            />
          </div>
        </FormRow>
      </GroupedSection>

      <GroupedSection title="Visibilidad" footer="Los borradores no se muestran en la tienda.">
        <FormRow label="Publicado" htmlFor="isActive">
          <div className="flex justify-end">
            <Toggle
              id="isActive"
              checked={form.isActive}
              onChange={(v) => set("isActive", v)}
              label="Publicado"
            />
          </div>
        </FormRow>
      </GroupedSection>

      {product &&
        (product.archivedAt ? (
          <button onClick={() => archive.mutate(false)} className={buttonPlain}>
            <ArchiveRestore className="h-4 w-4" /> Restaurar producto
          </button>
        ) : (
          <ConfirmDialog
            trigger={
              <button className={buttonDestructive}>
                <Archive className="h-4 w-4" /> Archivar producto
              </button>
            }
            title="¿Archivar este producto?"
            description="Dejará de verse en la tienda. Los pedidos anteriores lo conservan y puedes restaurarlo cuando quieras."
            confirmLabel="Archivar"
            onConfirm={() => archive.mutate(true)}
          />
        ))}

      <SaveBar
        dirty={dirty || !product}
        saving={save.isPending}
        onSave={onSave}
        onDiscard={() => (product ? setForm(initial) : void navigate({ to: "/admin/productos" }))}
      />
    </>
  );
}
