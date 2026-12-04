import { useState } from "react";

import { useHydrated } from "@/lib/use-hydrated";

import type { CartLine } from "@/lib/cart";
import type { CheckoutField, CheckoutInput } from "@/shared/checkout";
import { formatMoney } from "@/shared/money";
import { normalizeVePhone } from "@/shared/phone";
import type {
  CreateOrderResult,
  LineProblem,
  PublicDeliveryMethod,
  PublicPaymentMethod,
} from "@/shared/types";
import { DeliveryFields, type DeliveryValues } from "./DeliveryFields";
import { Field } from "./fields";

type Props = {
  deliveryMethods: PublicDeliveryMethod[];
  paymentMethods: PublicPaymentMethod[];
  lines: (CartLine & { unitPriceCents?: number })[];
  submit: (input: CheckoutInput) => Promise<CreateOrderResult>;
  onDone: (r: Extract<CreateOrderResult, { ok: true }>) => void | Promise<void>;
  onLinesChanged: (lines: LineProblem[]) => void;
};

const MESSAGES: Record<string, string> = {
  STORE_NOT_CONFIGURED:
    "La tienda aún no tiene WhatsApp configurado. Escríbenos por nuestras redes mientras lo resolvemos.",
  RATE_LIMITED:
    "Recibimos muchos pedidos desde tu conexión. Espera un momento y vuelve a intentarlo.",
  LINES_CHANGED:
    "Algunos productos o precios cambiaron mientras comprabas. Ya actualizamos el resumen: revísalo y vuelve a enviar tu pedido.",
  INVALID: "Revisa los datos marcados.",
  NETWORK: "No pudimos enviar tu pedido. Revisa tu conexión e intenta de nuevo.",
};

const costLabel = (c: number | null) =>
  c === null ? "a convenir" : c === 0 ? "gratis" : formatMoney(c);

export function CheckoutForm({
  deliveryMethods,
  paymentMethods,
  lines,
  submit,
  onDone,
  onLinesChanged,
}: Props) {
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [deliveryId, setDeliveryId] = useState(deliveryMethods[0]?.id ?? 0);
  const [paymentId, setPaymentId] = useState(paymentMethods[0]?.id ?? 0);
  const [extra, setExtra] = useState<DeliveryValues>({});
  const [note, setNote] = useState("");
  const [website, setWebsite] = useState("");
  const [fieldErrors, setFieldErrors] = useState<CheckoutField[]>([]);
  const [localErrors, setLocalErrors] = useState<{ name?: string; phone?: string }>({});
  const [message, setMessage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const hydrated = useHydrated();

  const delivery = deliveryMethods.find((m) => m.id === deliveryId);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const errs: typeof localErrors = {};
    if (name.trim().length < 2) errs.name = "Escribe tu nombre";
    if (!normalizeVePhone(phone))
      errs.phone = "Escribe un teléfono válido, por ejemplo 0414-1234567";
    setLocalErrors(errs);
    if (errs.name || errs.phone) return;

    setSending(true);
    setMessage(null);
    setFieldErrors([]);
    try {
      const r = await submit({
        name: name.trim(),
        phone: phone.trim(),
        deliveryMethodId: deliveryId,
        paymentMethodId: paymentId,
        ...Object.fromEntries(Object.entries(extra).filter(([, v]) => v?.trim())),
        ...(note.trim() ? { note: note.trim() } : {}),
        ...(website ? { website } : {}),
        ...(delivery ? { expectedShippingCents: delivery.costCents } : {}),
        lines,
      });
      if (r.ok) {
        await onDone(r);
        return;
      }
      setMessage(MESSAGES[r.code] ?? MESSAGES["INVALID"]!);
      if (r.code === "INVALID" && r.fields) setFieldErrors(r.fields);
      if (r.code === "LINES_CHANGED") onLinesChanged(r.lines);
    } catch {
      setMessage(MESSAGES["NETWORK"]!);
    } finally {
      setSending(false);
    }
  }

  return (
    <form method="post" onSubmit={onSubmit} noValidate className="space-y-8">
      <section>
        <h2 className="mb-4 text-xl font-semibold">1. Tus datos</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            name="name"
            label="Nombre y apellido"
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            error={localErrors.name}
          />
          <Field
            name="phone"
            label="Teléfono (WhatsApp)"
            required
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            placeholder="0414-1234567"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            error={localErrors.phone}
          />
        </div>
      </section>

      <fieldset>
        <legend className="mb-4 text-xl font-semibold">2. Entrega</legend>
        <div className="grid gap-3">
          {deliveryMethods.map((m) => (
            <label
              key={m.id}
              className={`flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-card p-4 ${m.id === deliveryId ? "border-primary" : "border-border"}`}
            >
              <input
                type="radio"
                name="delivery"
                className="mt-1 accent-[var(--primary)]"
                checked={m.id === deliveryId}
                onChange={() => setDeliveryId(m.id)}
              />
              <span className="flex-1">
                <span className="flex justify-between gap-3 font-semibold">
                  <span>{m.name}</span>
                  <span className="shrink-0 text-sm text-muted-foreground">
                    {costLabel(m.costCents)}
                  </span>
                </span>
                {m.description && (
                  <span className="mt-0.5 block text-sm text-muted-foreground">
                    {m.description}
                  </span>
                )}
              </span>
            </label>
          ))}
        </div>
        {delivery && (
          <div className="mt-4">
            <DeliveryFields
              method={delivery}
              values={extra}
              errors={fieldErrors}
              onChange={(f, v) => setExtra((p) => ({ ...p, [f]: v }))}
            />
          </div>
        )}
      </fieldset>

      <fieldset>
        <legend className="mb-4 text-xl font-semibold">3. Pago</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {paymentMethods.map((m) => (
            <label
              key={m.id}
              className={`flex cursor-pointer items-center gap-3 rounded-2xl border-2 bg-card p-4 font-semibold ${m.id === paymentId ? "border-primary" : "border-border"}`}
            >
              <input
                type="radio"
                name="payment"
                className="accent-[var(--primary)]"
                checked={m.id === paymentId}
                onChange={() => setPaymentId(m.id)}
              />
              {m.name}
            </label>
          ))}
        </div>
      </fieldset>

      <label htmlFor="f-note" className="block">
        <span className="mb-1 block text-sm font-semibold">
          Nota <span className="font-normal text-muted-foreground">(opcional)</span>
        </span>
        <textarea
          id="f-note"
          rows={3}
          maxLength={1000}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="w-full rounded-2xl border border-input bg-card px-4 py-3 text-base outline-hidden focus:ring-2 focus:ring-ring"
        />
      </label>

      {/* Honeypot: hidden from people and assistive tech; bots fill it. */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
      />

      {message && (
        <p
          role="alert"
          className="rounded-2xl bg-destructive/10 p-4 font-semibold text-destructive"
        >
          {message}
        </p>
      )}

      <button
        disabled={sending || !hydrated || !lines.length}
        className="w-full rounded-full bg-primary px-8 py-4 text-lg font-bold text-primary-foreground disabled:opacity-60 sm:w-auto"
      >
        {sending ? "Enviando…" : "Enviar pedido por WhatsApp"}
      </button>
    </form>
  );
}
