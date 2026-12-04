import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ChevronLeft, ExternalLink, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import { ImageField, SwitchField, TextField } from "@/components/admin/fields";
import {
  buttonDestructive,
  buttonPlain,
  EmptyState,
  GroupedSection,
  PageHeader,
  textareaClass,
} from "@/components/admin/Grouped";
import { SaveBar } from "@/components/admin/SaveBar";
import { Markdown } from "@/components/site/Markdown";
import { deletePageFn, getPageFn, savePageFn } from "@/server/fns/admin-content";
import type { PageInput } from "@/shared/product";

export const Route = createFileRoute("/admin/_authed/sitio/paginas/$slug")({
  component: PageEditorRoute,
});

type Page = NonNullable<Awaited<ReturnType<typeof getPageFn>>>;

function PageEditorRoute() {
  const { slug } = Route.useParams();
  const isNew = slug === "nueva";
  const { data, isPending } = useQuery({
    queryKey: ["admin", "page", slug],
    queryFn: () => getPageFn({ data: { slug } }),
    enabled: !isNew,
  });
  if (!isNew && isPending) return <div className="h-96 animate-pulse rounded-xl bg-a-grouped" />;
  if (!isNew && !data) return <EmptyState title="Página no encontrada" />;
  return <PageEditor key={slug} page={isNew ? null : data!} />;
}

function PageEditor({ page }: { page: Page | null }) {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const initial = useMemo<PageInput>(
    () => ({
      ...(page ? { id: page.id, slug: page.slug } : {}),
      title: page?.title ?? "",
      body: page?.body ?? "",
      imageUrl: page?.imageUrl ?? null,
      visible: page?.visible ?? true,
      seoTitle: page?.seoTitle ?? null,
      seoDescription: page?.seoDescription ?? null,
    }),
    [page],
  );
  const [form, setForm] = useState<PageInput>(initial);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const isAbout = page?.slug === "nosotros";
  const publicUrl = isAbout ? "/nosotros" : `/p/${page?.slug}`;
  const save = useMutation({
    mutationFn: () => savePageFn({ data: form }),
    onSuccess: async (p) => {
      void qc.invalidateQueries({ queryKey: ["admin", "pages"] });
      void qc.invalidateQueries({ queryKey: ["page"] });
      qc.setQueryData(["admin", "page", p.slug], p);
      toast.success("Página guardada");
      if (p.slug !== page?.slug)
        await navigate({
          to: "/admin/sitio/paginas/$slug",
          params: { slug: p.slug },
          replace: true,
        });
    },
    onError: (e) =>
      toast.error(
        e instanceof Error && e.message === "SLUG_TAKEN"
          ? "Ya existe una página con esa dirección"
          : "No se pudo guardar",
      ),
  });
  const del = useMutation({
    mutationFn: () => deletePageFn({ data: { slug: page!.slug } }),
    onSuccess: async () => {
      void qc.invalidateQueries({ queryKey: ["admin", "pages"] });
      toast.success("Página eliminada");
      await navigate({ to: "/admin/sitio/paginas" });
    },
  });

  return (
    <>
      <Link to="/admin/sitio/paginas" className={`${buttonPlain} -ml-3 mb-2`}>
        <ChevronLeft className="h-5 w-5" /> Páginas
      </Link>
      <PageHeader
        title={page ? page.title : "Nueva página"}
        actions={
          page && (
            <a href={publicUrl} target="_blank" rel="noreferrer" className={buttonPlain}>
              <ExternalLink className="h-4 w-4" /> Ver página
            </a>
          )
        }
      />
      <GroupedSection>
        <TextField
          label="Título"
          value={form.title}
          onChange={(v) => setForm({ ...form, title: v })}
        />
        {page && !isAbout && (
          <TextField
            label="Dirección"
            value={form.slug ?? ""}
            onChange={(v) => setForm({ ...form, slug: v })}
            hint={`/p/${form.slug || "…"}`}
          />
        )}
        <SwitchField
          label="Visible"
          checked={form.visible}
          onChange={(v) => setForm({ ...form, visible: v })}
        />
      </GroupedSection>

      <GroupedSection
        title="Contenido"
        footer="Formato: **negrita**, *cursiva*, listas con «- », enlaces [texto](https://…) y tablas."
      >
        <div className="flex gap-1 p-2" role="tablist">
          {(["edit", "preview"] as const).map((t) => (
            <button
              key={t}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={`min-h-9 flex-1 rounded-lg text-[13px] font-semibold ${tab === t ? "bg-a-fill" : "text-a-secondary"}`}
            >
              {t === "edit" ? "Editar" : "Vista previa"}
            </button>
          ))}
        </div>
        <div className="p-3">
          {tab === "edit" ? (
            <textarea
              aria-label="Contenido"
              rows={14}
              value={form.body}
              onChange={(e) => setForm({ ...form, body: e.target.value })}
              className={`${textareaClass} font-mono text-[14px]`}
            />
          ) : (
            <div className="min-h-40 rounded-lg bg-white p-4 text-[15px] text-neutral-800">
              <Markdown>{form.body || "_Sin contenido_"}</Markdown>
            </div>
          )}
        </div>
      </GroupedSection>

      <GroupedSection title="Imagen" footer="Opcional. En «Nosotros» se muestra junto al texto.">
        <ImageField
          value={{ url: form.imageUrl ?? "" }}
          onChange={(v) => setForm({ ...form, imageUrl: v.url || null })}
        />
      </GroupedSection>

      <GroupedSection title="Buscadores" footer="Opcional. Si lo dejas vacío se usa el título.">
        <TextField
          label="Título SEO"
          value={form.seoTitle ?? ""}
          onChange={(v) => setForm({ ...form, seoTitle: v || null })}
        />
        <TextField
          label="Descripción SEO"
          value={form.seoDescription ?? ""}
          onChange={(v) => setForm({ ...form, seoDescription: v || null })}
        />
      </GroupedSection>

      {page && !isAbout && (
        <ConfirmDialog
          trigger={
            <button className={buttonDestructive}>
              <Trash2 className="h-4 w-4" /> Eliminar página
            </button>
          }
          title="¿Eliminar esta página?"
          description="Los enlaces que apunten a ella dejarán de funcionar. Esta acción no se puede deshacer."
          confirmLabel="Eliminar"
          onConfirm={() => del.mutate()}
        />
      )}

      <SaveBar
        dirty={!page || JSON.stringify(form) !== JSON.stringify(initial)}
        saving={save.isPending}
        onSave={() => (form.title.trim() ? save.mutate() : toast.error("Escribe el título"))}
        onDiscard={() => (page ? setForm(initial) : void navigate({ to: "/admin/sitio/paginas" }))}
      />
    </>
  );
}
