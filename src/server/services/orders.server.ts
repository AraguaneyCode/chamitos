import { randomBytes } from "node:crypto";
import { and, eq } from "drizzle-orm";

import { checkoutSchema, requiredFieldsFor, type CheckoutField, type CheckoutInput } from "@/shared/checkout";
import type { OrderSummaryPublic } from "@/shared/types";
import { buildOrderMessage, waLink } from "@/shared/whatsapp";
import type { Db } from "../db/client.server";
import * as t from "../db/schema";
import { getCartProducts } from "./catalog.server";
import { hitRateLimit } from "./rate-limit.server";
import { getSettingsRow } from "./settings.server";

export const ORDER_RATE_LIMIT = { limit: 10, windowSec: 3600 };

export type LineProblem = { productId: number; size: string; reason: "gone" | "sold_out" };

export type CreateOrderResult =
  | { ok: true; number: number; token: string; whatsappUrl: string }
  | { ok: false; code: "RATE_LIMITED" | "STORE_NOT_CONFIGURED" }
  | { ok: false; code: "INVALID"; fields?: CheckoutField[] }
  | { ok: false; code: "LINES_CHANGED"; lines: LineProblem[] };

const CHECKOUT_FIELDS: CheckoutField[] = ["state", "city", "address", "reference", "idNumber", "agencyOffice"];

/** Validates, re-prices from the DB, saves the order and returns the WhatsApp hand-off link. */
export async function createOrder(db: Db, raw: CheckoutInput, ip: string): Promise<CreateOrderResult> {
  if (raw.website) return { ok: false, code: "INVALID" };
  if (!(await hitRateLimit(db, `order:${ip}`, ORDER_RATE_LIMIT.limit, ORDER_RATE_LIMIT.windowSec))) {
    return { ok: false, code: "RATE_LIMITED" };
  }

  const parsed = checkoutSchema.safeParse(raw);
  if (!parsed.success) {
    const fields = parsed.error.issues
      .map((i) => i.path[0])
      .filter((p): p is CheckoutField => CHECKOUT_FIELDS.includes(p as CheckoutField));
    return fields.length ? { ok: false, code: "INVALID", fields } : { ok: false, code: "INVALID" };
  }
  const input = parsed.data;

  const store = await getSettingsRow(db);
  if (!store.whatsappNumber) return { ok: false, code: "STORE_NOT_CONFIGURED" };

  const [delivery] = await db
    .select()
    .from(t.deliveryMethods)
    .where(and(eq(t.deliveryMethods.id, input.deliveryMethodId), eq(t.deliveryMethods.active, true)));
  const [payment] = await db
    .select()
    .from(t.paymentMethods)
    .where(and(eq(t.paymentMethods.id, input.paymentMethodId), eq(t.paymentMethods.active, true)));
  if (!delivery || !payment) return { ok: false, code: "INVALID" };

  const missing = requiredFieldsFor(delivery).filter((f) => !input[f]);
  if (missing.length) return { ok: false, code: "INVALID", fields: missing };

  const catalog = new Map((await getCartProducts(db, input.lines.map((l) => l.productId))).map((p) => [p.id, p]));
  const problems: LineProblem[] = [];
  const items = input.lines.flatMap((l) => {
    const p = catalog.get(l.productId);
    const size = p?.sizes.find((s) => s.label === l.size);
    if (!p || !size) {
      problems.push({ productId: l.productId, size: l.size, reason: "gone" });
      return [];
    }
    if (size.soldOut) {
      problems.push({ productId: l.productId, size: l.size, reason: "sold_out" });
      return [];
    }
    return [{ productId: p.id, name: p.name, size: l.size, qty: l.qty, unitPriceCents: p.priceCents, lineTotalCents: p.priceCents * l.qty }];
  });
  if (problems.length) return { ok: false, code: "LINES_CHANGED", lines: problems };

  // Only keep the fields this delivery method asks for (plus reference with an address).
  const wanted = new Set<CheckoutField>(requiredFieldsFor(delivery));
  if (delivery.asksAddress) wanted.add("reference");
  const pick = (f: CheckoutField) => (wanted.has(f) && input[f] ? input[f]! : null);

  const subtotalCents = items.reduce((a, i) => a + i.lineTotalCents, 0);
  const shippingCents = delivery.costCents;
  const totalCents = subtotalCents + (shippingCents ?? 0);
  const token = randomBytes(16).toString("hex");

  const { number, text } = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(t.orders)
      .values({
        publicToken: token,
        customerName: input.name,
        customerPhone: input.phone,
        idNumber: pick("idNumber"),
        state: pick("state"),
        city: pick("city"),
        address: pick("address"),
        reference: pick("reference"),
        agencyOffice: pick("agencyOffice"),
        deliveryMethodId: delivery.id,
        deliveryMethodName: delivery.name,
        paymentMethodId: payment.id,
        paymentMethodName: payment.name,
        customerNote: input.note || null,
        subtotalCents,
        shippingCents,
        totalCents,
        whatsappText: "",
      })
      .$returningId();
    const number = row!.id;
    await tx.insert(t.orderItems).values(
      items.map((i) => ({
        orderId: number,
        productId: i.productId,
        productName: i.name,
        sizeLabel: i.size,
        unitPriceCents: i.unitPriceCents,
        qty: i.qty,
        lineTotalCents: i.lineTotalCents,
      })),
    );
    const text = buildOrderMessage({
      number,
      storeName: store.storeName,
      intro: store.orderMessageIntro,
      items,
      subtotalCents,
      shippingCents,
      totalCents,
      customer: {
        name: input.name,
        phone: input.phone,
        state: pick("state") ?? undefined,
        city: pick("city") ?? undefined,
        address: pick("address") ?? undefined,
        reference: pick("reference") ?? undefined,
        agencyOffice: pick("agencyOffice") ?? undefined,
        idNumber: pick("idNumber") ?? undefined,
      },
      deliveryName: delivery.name,
      paymentName: payment.name,
      paymentInstructions: payment.instructions,
      note: input.note,
    });
    await tx.update(t.orders).set({ whatsappText: text }).where(eq(t.orders.id, number));
    return { number, text };
  });

  return { ok: true, number, token, whatsappUrl: waLink(store.whatsappNumber, text) };
}

/** Confirmation-page view of an order. Deliberately carries no customer personal data. */
export async function getOrderByToken(db: Db, token: string): Promise<OrderSummaryPublic | null> {
  if (!/^[0-9a-f]{32}$/.test(token)) return null;
  const o = await db.query.orders.findFirst({ where: eq(t.orders.publicToken, token), with: { items: true } });
  if (!o) return null;
  const [payment] = await db.select().from(t.paymentMethods).where(eq(t.paymentMethods.id, o.paymentMethodId));
  return {
    number: o.id,
    createdAt: o.createdAt.toISOString(),
    items: o.items.map((i) => ({ name: i.productName, size: i.sizeLabel, qty: i.qty, lineTotalCents: i.lineTotalCents })),
    subtotalCents: o.subtotalCents,
    shippingCents: o.shippingCents,
    totalCents: o.totalCents,
    deliveryName: o.deliveryMethodName,
    paymentName: o.paymentMethodName,
    paymentInstructions: payment?.instructions ?? "",
  };
}
