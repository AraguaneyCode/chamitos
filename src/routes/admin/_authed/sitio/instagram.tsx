import { createFileRoute, Link } from "@tanstack/react-router";

import { SwitchField, TextField } from "@/components/admin/fields";
import { GroupedSection, PageHeader } from "@/components/admin/Grouped";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { SaveBar } from "@/components/admin/SaveBar";
import { useContentEditor } from "@/components/admin/useContentEditor";

export const Route = createFileRoute("/admin/_authed/sitio/instagram")({
  component: InstagramEditor,
});

const KEYS = ["home.instagram"] as const;

function InstagramEditor() {
  const ed = useContentEditor(KEYS);
  const b = ed.draft?.["home.instagram"];
  if (!b) return <div className="h-96 animate-pulse rounded-xl bg-a-grouped" />;
  const set = (patch: Partial<typeof b>) => ed.set("home.instagram", { ...b, ...patch });
  return (
    <>
      <PageHeader title="Instagram" subtitle="El bloque de fotos al final del inicio." />
      <GroupedSection
        footer={
          <>
            El usuario y el enlace de Instagram se configuran en{" "}
            <Link to="/admin/ajustes/general" className="text-a-accent-text">
              Ajustes › General
            </Link>
            .
          </>
        }
      >
        <SwitchField label="Visible" checked={b.visible} onChange={(v) => set({ visible: v })} />
        <TextField label="Título" value={b.title} onChange={(v) => set({ title: v })} />
        <TextField label="Texto" value={b.subtitle} onChange={(v) => set({ subtitle: v })} />
      </GroupedSection>
      <GroupedSection
        title="Fotos"
        footer="Hasta 6 fotos. Cada una enlaza a tu perfil de Instagram."
      >
        <ImageUploader
          folder="instagram"
          max={6}
          value={b.images}
          onChange={(v) =>
            set({ images: v.map((i) => ({ url: i.url, ...(i.key ? { key: i.key } : {}) })) })
          }
        />
      </GroupedSection>
      <SaveBar dirty={ed.dirty} saving={ed.saving} onSave={ed.save} onDiscard={ed.discard} />
    </>
  );
}
