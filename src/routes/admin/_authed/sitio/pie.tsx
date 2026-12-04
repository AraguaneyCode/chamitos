import { createFileRoute } from "@tanstack/react-router";
import { Plus, X } from "lucide-react";

import { TextAreaField, TextField } from "@/components/admin/fields";
import { buttonPlain, GroupedSection, inputClass, PageHeader } from "@/components/admin/Grouped";
import { SaveBar } from "@/components/admin/SaveBar";
import { useContentEditor } from "@/components/admin/useContentEditor";

export const Route = createFileRoute("/admin/_authed/sitio/pie")({
  component: FooterEditor,
});

const KEYS = ["footer"] as const;

function FooterEditor() {
  const ed = useContentEditor(KEYS);
  const f = ed.draft?.footer;
  if (!f) return <div className="h-96 animate-pulse rounded-xl bg-a-grouped" />;
  const set = (patch: Partial<typeof f>) => ed.set("footer", { ...f, ...patch });
  const setCol = (i: number, patch: Partial<(typeof f.columns)[number]>) =>
    set({ columns: f.columns.map((c, j) => (j === i ? { ...c, ...patch } : c)) });
  return (
    <>
      <PageHeader
        title="Pie de página"
        subtitle="Aparece al final de todas las páginas. Los datos de contacto vienen de Ajustes › General."
      />
      <GroupedSection footer={ed.errors.get("footer")}>
        <TextAreaField
          label="Frase"
          rows={2}
          value={f.tagline}
          onChange={(v) => set({ tagline: v })}
        />
        <TextField label="Derechos" value={f.copyright} onChange={(v) => set({ copyright: v })} />
      </GroupedSection>
      {f.columns.map((col, i) => (
        <GroupedSection
          key={i}
          title={`Columna ${i + 1}`}
          footer={
            <button
              onClick={() => set({ columns: f.columns.filter((_, j) => j !== i) })}
              className="text-a-red"
            >
              Quitar columna
            </button>
          }
        >
          <TextField label="Título" value={col.title} onChange={(v) => setCol(i, { title: v })} />
          {col.links.map((l, k) => (
            <div key={k} className="flex items-center gap-2 px-4 py-1.5">
              <input
                aria-label={`Enlace ${k + 1}: texto`}
                value={l.label}
                onChange={(e) =>
                  setCol(i, {
                    links: col.links.map((x, m) => (m === k ? { ...x, label: e.target.value } : x)),
                  })
                }
                className={inputClass}
                placeholder="Texto"
              />
              <input
                aria-label={`Enlace ${k + 1}: dirección`}
                value={l.href}
                onChange={(e) =>
                  setCol(i, {
                    links: col.links.map((x, m) => (m === k ? { ...x, href: e.target.value } : x)),
                  })
                }
                className={`${inputClass} text-a-secondary`}
                placeholder="/p/envios o https://…"
              />
              <button
                aria-label={`Quitar enlace ${k + 1}`}
                onClick={() => setCol(i, { links: col.links.filter((_, m) => m !== k) })}
                className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-a-secondary hover:bg-a-fill"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
          {col.links.length < 8 && (
            <button
              onClick={() => setCol(i, { links: [...col.links, { label: "", href: "" }] })}
              className={`${buttonPlain} w-full justify-start rounded-none px-4`}
            >
              <Plus className="h-4 w-4" /> Agregar enlace
            </button>
          )}
        </GroupedSection>
      ))}
      {f.columns.length < 4 && (
        <button
          onClick={() => set({ columns: [...f.columns, { title: "Nueva columna", links: [] }] })}
          className={buttonPlain}
        >
          <Plus className="h-4 w-4" /> Agregar columna
        </button>
      )}
      <SaveBar dirty={ed.dirty} saving={ed.saving} onSave={ed.save} onDiscard={ed.discard} />
    </>
  );
}
