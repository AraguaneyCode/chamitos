import { createFileRoute } from "@tanstack/react-router";
import { ExternalLink, Plus, X } from "lucide-react";

import {
  ImageField,
  LinkField,
  SwitchField,
  TextAreaField,
  TextField,
} from "@/components/admin/fields";
import { buttonPlain, GroupedSection, inputClass, PageHeader } from "@/components/admin/Grouped";
import { SaveBar } from "@/components/admin/SaveBar";
import { SortableList } from "@/components/admin/SortableList";
import { useContentEditor } from "@/components/admin/useContentEditor";
import { TRUST_ICONS } from "@/shared/content";

export const Route = createFileRoute("/admin/_authed/sitio/inicio")({
  component: HomeEditor,
});

const KEYS = [
  "home.hero",
  "home.intro",
  "home.ages_section",
  "home.categories_section",
  "home.offer",
  "home.featured",
  "home.brands",
  "home.trust_badges",
  "home.newsletter",
] as const;
const ICON_LABEL: Record<(typeof TRUST_ICONS)[number], string> = {
  truck: "Camión",
  shield: "Escudo",
  return: "Devolución",
  support: "Atención",
  heart: "Corazón",
  star: "Estrella",
};

function HomeEditor() {
  const ed = useContentEditor(KEYS);
  const d = ed.draft;
  if (!d) return <div className="h-96 animate-pulse rounded-xl bg-a-grouped" />;
  const err = (k: (typeof KEYS)[number]) => ed.errors.get(k);

  return (
    <>
      <PageHeader
        title="Inicio"
        subtitle="Los bloques de la página principal, en el orden en que aparecen."
        actions={
          <a href="/" target="_blank" rel="noreferrer" className={buttonPlain}>
            <ExternalLink className="h-4 w-4" /> Ver página
          </a>
        }
      />

      <GroupedSection title="Portada" footer={err("home.hero")}>
        <SwitchField
          label="Visible"
          checked={d["home.hero"].visible}
          onChange={(v) => ed.set("home.hero", { ...d["home.hero"], visible: v })}
        />
        <TextField
          label="Etiqueta"
          value={d["home.hero"].eyebrow}
          onChange={(v) => ed.set("home.hero", { ...d["home.hero"], eyebrow: v })}
        />
        <TextField
          label="Título"
          value={d["home.hero"].title}
          onChange={(v) => ed.set("home.hero", { ...d["home.hero"], title: v })}
        />
        <TextAreaField
          label="Texto"
          value={d["home.hero"].subtitle}
          onChange={(v) => ed.set("home.hero", { ...d["home.hero"], subtitle: v })}
        />
        <LinkField
          label="Botón principal"
          value={d["home.hero"].primaryCta}
          onChange={(v) => ed.set("home.hero", { ...d["home.hero"], primaryCta: v })}
        />
        <LinkField
          label="Botón secundario"
          value={d["home.hero"].secondaryCta}
          onChange={(v) => ed.set("home.hero", { ...d["home.hero"], secondaryCta: v })}
        />
        <ImageField
          value={d["home.hero"].image}
          onChange={(v) => ed.set("home.hero", { ...d["home.hero"], image: v })}
        />
      </GroupedSection>

      <GroupedSection title="Presentación" footer={err("home.intro")}>
        <SwitchField
          label="Visible"
          checked={d["home.intro"].visible}
          onChange={(v) => ed.set("home.intro", { ...d["home.intro"], visible: v })}
        />
        <TextField
          label="Título"
          value={d["home.intro"].title}
          onChange={(v) => ed.set("home.intro", { ...d["home.intro"], title: v })}
        />
        <TextAreaField
          label="Texto"
          rows={4}
          value={d["home.intro"].body}
          onChange={(v) => ed.set("home.intro", { ...d["home.intro"], body: v })}
        />
      </GroupedSection>

      <GroupedSection
        title="Compra por edad"
        footer="Las fotos y nombres se editan en Categorías y edades."
      >
        <SwitchField
          label="Visible"
          checked={d["home.ages_section"].visible}
          onChange={(v) => ed.set("home.ages_section", { visible: v })}
        />
      </GroupedSection>

      <GroupedSection title="Categorías" footer={err("home.categories_section")}>
        <SwitchField
          label="Visible"
          checked={d["home.categories_section"].visible}
          onChange={(v) =>
            ed.set("home.categories_section", { ...d["home.categories_section"], visible: v })
          }
        />
        <TextField
          label="Título"
          value={d["home.categories_section"].title}
          onChange={(v) =>
            ed.set("home.categories_section", { ...d["home.categories_section"], title: v })
          }
        />
        <TextField
          label="Texto"
          value={d["home.categories_section"].subtitle}
          onChange={(v) =>
            ed.set("home.categories_section", { ...d["home.categories_section"], subtitle: v })
          }
        />
      </GroupedSection>

      <GroupedSection title="Lo que ofrecemos" footer={err("home.offer")}>
        <SwitchField
          label="Visible"
          checked={d["home.offer"].visible}
          onChange={(v) => ed.set("home.offer", { ...d["home.offer"], visible: v })}
        />
        <TextField
          label="Etiqueta"
          value={d["home.offer"].eyebrow}
          onChange={(v) => ed.set("home.offer", { ...d["home.offer"], eyebrow: v })}
        />
        <TextField
          label="Título"
          value={d["home.offer"].title}
          onChange={(v) => ed.set("home.offer", { ...d["home.offer"], title: v })}
        />
        {d["home.offer"].bullets.map((b, i) => (
          <div key={i} className="flex items-start gap-2 px-4 py-2.5">
            <div className="flex-1 space-y-1">
              <input
                aria-label={`Punto ${i + 1}: título`}
                value={b.title}
                onChange={(e) =>
                  ed.set("home.offer", {
                    ...d["home.offer"],
                    bullets: d["home.offer"].bullets.map((x, j) =>
                      j === i ? { ...x, title: e.target.value } : x,
                    ),
                  })
                }
                className={`${inputClass} font-medium`}
                placeholder="Título"
              />
              <input
                aria-label={`Punto ${i + 1}: texto`}
                value={b.text}
                onChange={(e) =>
                  ed.set("home.offer", {
                    ...d["home.offer"],
                    bullets: d["home.offer"].bullets.map((x, j) =>
                      j === i ? { ...x, text: e.target.value } : x,
                    ),
                  })
                }
                className={`${inputClass} text-a-secondary`}
                placeholder="Texto"
              />
            </div>
            <button
              aria-label={`Quitar punto ${i + 1}`}
              onClick={() =>
                ed.set("home.offer", {
                  ...d["home.offer"],
                  bullets: d["home.offer"].bullets.filter((_, j) => j !== i),
                })
              }
              className="grid h-11 w-11 place-items-center rounded-full text-a-secondary hover:bg-a-fill"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
        {d["home.offer"].bullets.length < 6 && (
          <button
            onClick={() =>
              ed.set("home.offer", {
                ...d["home.offer"],
                bullets: [...d["home.offer"].bullets, { title: "", text: "" }],
              })
            }
            className={`${buttonPlain} w-full justify-start rounded-none px-4`}
          >
            <Plus className="h-4 w-4" /> Agregar punto
          </button>
        )}
        <LinkField
          label="Botón"
          value={d["home.offer"].cta}
          onChange={(v) => ed.set("home.offer", { ...d["home.offer"], cta: v })}
        />
        <ImageField
          value={d["home.offer"].image}
          onChange={(v) => ed.set("home.offer", { ...d["home.offer"], image: v })}
        />
      </GroupedSection>

      <GroupedSection
        title="Productos destacados"
        footer={
          err("home.featured") ??
          "Marca productos como «Destacado» en su ficha para mostrarlos aquí."
        }
      >
        <SwitchField
          label="Visible"
          checked={d["home.featured"].visible}
          onChange={(v) => ed.set("home.featured", { ...d["home.featured"], visible: v })}
        />
        <TextField
          label="Título"
          value={d["home.featured"].title}
          onChange={(v) => ed.set("home.featured", { ...d["home.featured"], title: v })}
        />
      </GroupedSection>

      <GroupedSection title="Marcas" footer={err("home.brands")}>
        <SwitchField
          label="Visible"
          checked={d["home.brands"].visible}
          onChange={(v) => ed.set("home.brands", { ...d["home.brands"], visible: v })}
        />
        <SortableList
          items={d["home.brands"].names.map((n, i) => ({ n, i }))}
          getId={(x) => `${x.i}`}
          onReorder={(next) =>
            ed.set("home.brands", { ...d["home.brands"], names: next.map((x) => x.n) })
          }
          renderItem={({ n, i }) => (
            <div className="flex items-center gap-2 pr-2">
              <input
                aria-label={`Marca ${i + 1}`}
                value={n}
                onChange={(e) =>
                  ed.set("home.brands", {
                    ...d["home.brands"],
                    names: d["home.brands"].names.map((x, j) => (j === i ? e.target.value : x)),
                  })
                }
                className={inputClass}
              />
              <button
                aria-label={`Quitar marca ${i + 1}`}
                onClick={() =>
                  ed.set("home.brands", {
                    ...d["home.brands"],
                    names: d["home.brands"].names.filter((_, j) => j !== i),
                  })
                }
                className="grid h-11 w-11 place-items-center rounded-full text-a-secondary hover:bg-a-fill"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        />
        {d["home.brands"].names.length < 12 && (
          <button
            onClick={() =>
              ed.set("home.brands", { ...d["home.brands"], names: [...d["home.brands"].names, ""] })
            }
            className={`${buttonPlain} w-full justify-start rounded-none px-4`}
          >
            <Plus className="h-4 w-4" /> Agregar marca
          </button>
        )}
      </GroupedSection>

      <GroupedSection title="Ventajas" footer={err("home.trust_badges")}>
        <SwitchField
          label="Visible"
          checked={d["home.trust_badges"].visible}
          onChange={(v) => ed.set("home.trust_badges", { ...d["home.trust_badges"], visible: v })}
        />
        {d["home.trust_badges"].items.map((b, i) => {
          const update = (patch: Partial<typeof b>) =>
            ed.set("home.trust_badges", {
              ...d["home.trust_badges"],
              items: d["home.trust_badges"].items.map((x, j) => (j === i ? { ...x, ...patch } : x)),
            });
          return (
            <div key={i} className="flex items-start gap-2 px-4 py-2.5">
              <select
                aria-label={`Ventaja ${i + 1}: ícono`}
                value={b.icon}
                onChange={(e) => update({ icon: e.target.value as typeof b.icon })}
                className="rounded-lg bg-a-fill px-2 py-2 text-[15px]"
              >
                {TRUST_ICONS.map((ic) => (
                  <option key={ic} value={ic}>
                    {ICON_LABEL[ic]}
                  </option>
                ))}
              </select>
              <div className="flex-1 space-y-1">
                <input
                  aria-label={`Ventaja ${i + 1}: título`}
                  value={b.title}
                  onChange={(e) => update({ title: e.target.value })}
                  className={`${inputClass} font-medium`}
                  placeholder="Título"
                />
                <input
                  aria-label={`Ventaja ${i + 1}: texto`}
                  value={b.text}
                  onChange={(e) => update({ text: e.target.value })}
                  className={`${inputClass} text-a-secondary`}
                  placeholder="Texto"
                />
              </div>
              <button
                aria-label={`Quitar ventaja ${i + 1}`}
                onClick={() =>
                  ed.set("home.trust_badges", {
                    ...d["home.trust_badges"],
                    items: d["home.trust_badges"].items.filter((_, j) => j !== i),
                  })
                }
                className="grid h-11 w-11 place-items-center rounded-full text-a-secondary hover:bg-a-fill"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          );
        })}
        {d["home.trust_badges"].items.length < 6 && (
          <button
            onClick={() =>
              ed.set("home.trust_badges", {
                ...d["home.trust_badges"],
                items: [...d["home.trust_badges"].items, { icon: "heart", title: "", text: "" }],
              })
            }
            className={`${buttonPlain} w-full justify-start rounded-none px-4`}
          >
            <Plus className="h-4 w-4" /> Agregar ventaja
          </button>
        )}
      </GroupedSection>

      <GroupedSection
        title="Boletín"
        footer={err("home.newsletter") ?? "Los correos se guardan en Ajustes › Suscriptores."}
      >
        <SwitchField
          label="Visible"
          checked={d["home.newsletter"].visible}
          onChange={(v) => ed.set("home.newsletter", { ...d["home.newsletter"], visible: v })}
        />
        <TextField
          label="Título"
          value={d["home.newsletter"].title}
          onChange={(v) => ed.set("home.newsletter", { ...d["home.newsletter"], title: v })}
        />
        <TextField
          label="Texto"
          value={d["home.newsletter"].text}
          onChange={(v) => ed.set("home.newsletter", { ...d["home.newsletter"], text: v })}
        />
        <TextField
          label="Mensaje de gracias"
          value={d["home.newsletter"].successText}
          onChange={(v) => ed.set("home.newsletter", { ...d["home.newsletter"], successText: v })}
        />
      </GroupedSection>

      <SaveBar dirty={ed.dirty} saving={ed.saving} onSave={ed.save} onDiscard={ed.discard} />
    </>
  );
}
