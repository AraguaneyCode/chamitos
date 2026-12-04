import { createFileRoute } from "@tanstack/react-router";
import { useId } from "react";
import { toast } from "sonner";

import { ImageField, TextAreaField, TextField } from "@/components/admin/fields";
import { FormRow, GroupedSection, inputClass, PageHeader } from "@/components/admin/Grouped";
import { SaveBar } from "@/components/admin/SaveBar";
import { useContentEditor } from "@/components/admin/useContentEditor";
import { useSettingsEditor } from "@/components/admin/useSettingsEditor";

export const Route = createFileRoute("/admin/_authed/ajustes/general")({
  component: General,
});

const KEYS = ["seo", "shop.header", "cart.header", "order_confirmation"] as const;

function Checked({
  label,
  value,
  onChange,
  error,
  placeholder,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  error?: string | undefined;
  placeholder?: string;
  type?: string;
}) {
  const id = useId();
  return (
    <FormRow label={label} htmlFor={id} error={error}>
      <input
        id={id}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-invalid={!!error}
        className={inputClass}
      />
    </FormRow>
  );
}

function General() {
  const s = useSettingsEditor();
  const c = useContentEditor(KEYS);
  const d = s.draft;
  const k = c.draft;
  if (!d || !k) return <div className="h-96 animate-pulse rounded-xl bg-a-grouped" />;
  const onSave = async () => {
    if (s.errors.size || c.errors.size) return void toast.error("Revisa los campos marcados");
    try {
      if (s.dirty) await s.save.mutateAsync();
      if (c.dirty) c.save();
      else toast.success("Cambios publicados en la tienda");
    } catch {
      toast.error("No se pudieron guardar los cambios");
    }
  };
  return (
    <>
      <PageHeader title="General" />
      <GroupedSection
        title="Tienda"
        footer="Sin logo, el nombre se muestra con los colores de la tienda."
      >
        <Checked
          label="Nombre"
          value={d.storeName}
          onChange={(v) => s.set({ storeName: v })}
          error={s.errors.get("storeName")}
        />
        <ImageField
          value={{ url: d.logoUrl ?? "" }}
          onChange={(v) => s.set({ logoUrl: v.url || null })}
        />
      </GroupedSection>
      <GroupedSection
        title="Contacto"
        footer="Se muestran en el pie de página y en Contacto. El WhatsApp de pedidos está en Ajustes › WhatsApp."
      >
        <Checked
          label="Teléfono"
          value={d.contactPhone}
          onChange={(v) => s.set({ contactPhone: v })}
          type="tel"
          placeholder="0414-1234567"
        />
        <Checked
          label="Correo"
          value={d.contactEmail}
          onChange={(v) => s.set({ contactEmail: v })}
          error={s.errors.get("contactEmail")}
          type="email"
        />
        <Checked
          label="Dirección"
          value={d.address}
          onChange={(v) => s.set({ address: v })}
          placeholder="C.C. Sambil, Valencia"
        />
      </GroupedSection>
      <GroupedSection title="Redes sociales">
        <Checked
          label="Instagram (usuario)"
          value={d.instagramHandle}
          onChange={(v) => s.set({ instagramHandle: v })}
          placeholder="@kidloo.ve"
        />
        <Checked
          label="Instagram (enlace)"
          value={d.instagramUrl}
          onChange={(v) => s.set({ instagramUrl: v })}
          error={s.errors.get("instagramUrl")}
          placeholder="https://instagram.com/…"
        />
        <Checked
          label="Facebook"
          value={d.facebookUrl}
          onChange={(v) => s.set({ facebookUrl: v })}
          error={s.errors.get("facebookUrl")}
          placeholder="https://facebook.com/…"
        />
        <Checked
          label="TikTok"
          value={d.tiktokUrl}
          onChange={(v) => s.set({ tiktokUrl: v })}
          error={s.errors.get("tiktokUrl")}
          placeholder="https://tiktok.com/@…"
        />
      </GroupedSection>
      <GroupedSection
        title="Buscadores y redes"
        footer={
          c.errors.get("seo") ??
          "Título y descripción que aparecen en Google y al compartir el enlace."
        }
      >
        <TextField
          label="Título"
          value={k.seo.title}
          onChange={(v) => c.set("seo", { ...k.seo, title: v })}
        />
        <TextAreaField
          label="Descripción"
          rows={2}
          value={k.seo.description}
          onChange={(v) => c.set("seo", { ...k.seo, description: v })}
        />
      </GroupedSection>
      <GroupedSection title="Textos de páginas">
        <TextField
          label="Tienda: título"
          value={k["shop.header"].title}
          onChange={(v) => c.set("shop.header", { ...k["shop.header"], title: v })}
        />
        <TextField
          label="Tienda: texto"
          value={k["shop.header"].subtitle}
          onChange={(v) => c.set("shop.header", { ...k["shop.header"], subtitle: v })}
        />
        <TextField
          label="Carrito: título"
          value={k["cart.header"].title}
          onChange={(v) => c.set("cart.header", { ...k["cart.header"], title: v })}
        />
        <TextField
          label="Carrito: texto"
          value={k["cart.header"].subtitle}
          onChange={(v) => c.set("cart.header", { ...k["cart.header"], subtitle: v })}
        />
        <TextField
          label="Confirmación: título"
          value={k.order_confirmation.title}
          onChange={(v) => c.set("order_confirmation", { ...k.order_confirmation, title: v })}
        />
        <TextAreaField
          label="Confirmación: texto"
          value={k.order_confirmation.body}
          onChange={(v) => c.set("order_confirmation", { ...k.order_confirmation, body: v })}
        />
      </GroupedSection>
      <SaveBar
        dirty={s.dirty || c.dirty}
        saving={s.save.isPending || c.saving}
        onSave={() => void onSave()}
        onDiscard={() => (s.discard(), c.discard())}
      />
    </>
  );
}
