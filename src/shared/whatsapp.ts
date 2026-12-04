import { formatMoney } from "./money";

export type OrderForMessage = {
  number: number;
  storeName: string;
  intro: string;
  items: { name: string; size: string; qty: number; lineTotalCents: number }[];
  subtotalCents: number;
  shippingCents: number | null;
  totalCents: number;
  customer: {
    name: string;
    phone: string;
    state?: string | undefined;
    city?: string | undefined;
    address?: string | undefined;
    reference?: string | undefined;
    agencyOffice?: string | undefined;
    idNumber?: string | undefined;
  };
  deliveryName: string;
  paymentName: string;
  paymentInstructions: string;
  note?: string | undefined;
};

/** The order text sent to the store's WhatsApp (format fixed by the design spec §7). */
export function buildOrderMessage(o: OrderForMessage): string {
  const c = o.customer;
  const lines = [`🧸 Nuevo pedido #${o.number} — ${o.storeName}`];
  if (o.intro.trim()) lines.push(o.intro.trim());
  for (const i of o.items)
    lines.push(`${i.qty}× ${i.name} (${i.size}) — ${formatMoney(i.lineTotalCents)}`);
  const shipping = o.shippingCents === null ? "a convenir" : formatMoney(o.shippingCents);
  lines.push(`Subtotal: ${formatMoney(o.subtotalCents)} · Envío: ${shipping}`);
  lines.push(`Total: ${formatMoney(o.totalCents)}`);
  lines.push(`Nombre: ${c.name} · ${c.phone}`);

  let delivery = `Entrega: ${o.deliveryName}`;
  const place = [c.state, c.city].filter(Boolean).join(", ");
  if (place) delivery += ` — ${place}`;
  if (c.address) delivery += ` · Dirección: ${c.address}${c.reference ? ` (${c.reference})` : ""}`;
  if (c.agencyOffice) delivery += ` · Oficina: ${c.agencyOffice}`;
  if (c.idNumber) delivery += ` · C.I. ${c.idNumber}`;
  lines.push(delivery);

  lines.push(`Pago: ${o.paymentName}`);
  if (o.paymentInstructions.trim()) lines.push(o.paymentInstructions.trim());
  if (o.note?.trim()) lines.push(`Nota: ${o.note.trim()}`);
  return lines.join("\n");
}

export function waLink(phoneDigits: string, text: string): string {
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(text)}`;
}
