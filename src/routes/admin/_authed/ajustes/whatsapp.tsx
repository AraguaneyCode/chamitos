import { createFileRoute } from "@tanstack/react-router";
import { CheckCircle2, ExternalLink } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { TextAreaField } from "@/components/admin/fields";
import {
  buttonPlain,
  FormRow,
  GroupedSection,
  inputClass,
  PageHeader,
} from "@/components/admin/Grouped";
import { SaveBar } from "@/components/admin/SaveBar";
import { useSettingsEditor } from "@/components/admin/useSettingsEditor";
import { normalizeVePhone } from "@/shared/phone";
import { buildOrderMessage, waLink } from "@/shared/whatsapp";

export const Route = createFileRoute("/admin/_authed/ajustes/whatsapp")({
  component: WhatsAppSettings,
});

function WhatsAppSettings() {
  const s = useSettingsEditor();
  const [typed, setTyped] = useState("");
  useEffect(() => {
    if (s.draft && !typed) setTyped(s.draft.whatsappNumber ? `+${s.draft.whatsappNumber}` : "");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.draft?.whatsappNumber]);
  const d = s.draft;
  if (!d) return <div className="h-96 animate-pulse rounded-xl bg-a-grouped" />;
  const normalized = typed.trim() ? normalizeVePhone(typed) : "";
  const sample = buildOrderMessage({
    number: 1042,
    storeName: d.storeName,
    intro: d.orderMessageIntro,
    items: [{ name: "Suéter de punto menta", size: "1-2A", qty: 1, lineTotalCents: 3600 }],
    subtotalCents: 3600,
    shippingCents: null,
    totalCents: 3600,
    customer: { name: "María Pérez", phone: "0414-1234567", state: "Carabobo", city: "Valencia" },
    deliveryName: "Envío nacional",
    paymentName: "Pago Móvil",
    paymentInstructions: "",
  });
  return (
    <>
      <PageHeader title="WhatsApp" subtitle="A este número llegan los pedidos de la tienda." />
      <GroupedSection
        title="Número de pedidos"
        footer={
          normalized === null
            ? undefined
            : normalized
              ? "Los clientes abrirán este chat al enviar su pedido."
              : "Sin número, la tienda no puede recibir pedidos."
        }
      >
        <FormRow
          label="Número"
          htmlFor="wa"
          error={
            normalized === null
              ? "Escribe un número venezolano, por ejemplo 0414-1234567"
              : undefined
          }
        >
          <div className="flex items-center gap-2">
            <input
              id="wa"
              type="tel"
              inputMode="tel"
              value={typed}
              onChange={(e) => {
                setTyped(e.target.value);
                const n = e.target.value.trim() ? normalizeVePhone(e.target.value) : "";
                if (n !== null) s.set({ whatsappNumber: n });
              }}
              placeholder="0414-1234567"
              aria-invalid={normalized === null}
              className={inputClass}
            />
            {normalized && (
              <CheckCircle2 className="h-5 w-5 shrink-0 text-a-green" aria-label="Número válido" />
            )}
          </div>
        </FormRow>
        {normalized && (
          <a
            href={waLink(normalized, "Prueba desde la tienda ✅")}
            target="_blank"
            rel="noreferrer"
            className={`${buttonPlain} w-full justify-start rounded-none px-4`}
          >
            <ExternalLink className="h-4 w-4" /> Probar: abrir chat con +{normalized}
          </a>
        )}
      </GroupedSection>
      <GroupedSection title="Mensaje" footer="Texto opcional que va al inicio de cada pedido.">
        <TextAreaField
          label="Saludo"
          rows={2}
          value={d.orderMessageIntro}
          onChange={(v) => s.set({ orderMessageIntro: v })}
        />
      </GroupedSection>
      <GroupedSection title="Vista previa">
        <pre className="whitespace-pre-wrap p-4 font-system text-[13px] leading-relaxed text-a-secondary">
          {sample}
        </pre>
      </GroupedSection>
      <SaveBar
        dirty={s.dirty}
        saving={s.save.isPending}
        onSave={() =>
          normalized === null
            ? toast.error("Revisa el número")
            : s.save.mutate(undefined, {
                onSuccess: () => toast.success("WhatsApp actualizado"),
                onError: () => toast.error("No se pudo guardar"),
              })
        }
        onDiscard={() => {
          s.discard();
          setTyped("");
        }}
      />
    </>
  );
}
