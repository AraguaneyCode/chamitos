import { count, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import type { CheckoutInput } from "@/shared/checkout";
import type { Db } from "../db/client.server";
import { deliveryMethods, orders, paymentMethods, products, productSizes } from "../db/schema";
import { seededDb } from "../test/store";
import { getPublicProduct, getSiteShell, listPublicProducts } from "./catalog.server";
import { createOrder, getOrderByToken } from "./orders.server";

let db: Db;
beforeEach(async () => {
  db = await seededDb();
});

async function ids() {
  const dms = await db.select().from(deliveryMethods).orderBy(deliveryMethods.sortOrder);
  const pms = await db.select().from(paymentMethods).orderBy(paymentMethods.sortOrder);
  const sweater = (await db.query.products.findFirst({
    where: eq(products.slug, "sueter-punto-menta"),
    with: { sizes: true },
  }))!;
  return { pickup: dms[0]!, local: dms[1]!, agency: dms[2]!, pagoMovil: pms[0]!, sweater };
}

async function input(over: Partial<CheckoutInput> = {}): Promise<CheckoutInput> {
  const { pickup, pagoMovil, sweater } = await ids();
  return {
    name: "María Pérez",
    phone: "0414-1234567",
    deliveryMethodId: pickup.id,
    paymentMethodId: pagoMovil.id,
    lines: [{ productId: sweater.id, size: "1-2A", qty: 2 }],
    ...over,
  };
}

const orderCount = async () =>
  ((await db.select({ n: count() }).from(orders)) as [{ n: number }])[0].n;

describe("catalog", () => {
  it("site shell has content, taxons with counts, and active methods", async () => {
    const shell = await getSiteShell(db);
    expect(shell.settings.storeName).toBe("Kidloo");
    expect(shell.content["home.hero"].title).toBeTruthy();
    expect(shell.categories.find((c) => c.slug === "tejidos")?.productCount).toBe(2);
    expect(shell.deliveryMethods).toHaveLength(3);
    expect(shell.reviews).toHaveLength(3);
  });

  it("filters, sorts and tabs products", async () => {
    expect(
      (await listPublicProducts(db, { category: "tejidos" })).map((p) => p.slug).sort(),
    ).toEqual(["cardigan-tejido", "sueter-punto-menta"]);
    const low = await listPublicProducts(db, { sort: "low" });
    expect(low[0]!.priceCents).toBe(1800);
    expect(
      (await listPublicProducts(db, { tab: "sale" })).every((p) => p.compareAtCents !== null),
    ).toBe(true);
    expect((await listPublicProducts(db, { tab: "new" })).every((p) => p.isNew)).toBe(true);
  });

  it("hides inactive products and marks all-sold-out ones", async () => {
    const { sweater } = await ids();
    await db
      .update(productSizes)
      .set({ soldOut: true })
      .where(eq(productSizes.productId, sweater.id));
    expect((await getPublicProduct(db, "sueter-punto-menta"))?.soldOut).toBe(true);
    await db.update(products).set({ isActive: false }).where(eq(products.id, sweater.id));
    expect(await getPublicProduct(db, "sueter-punto-menta")).toBeNull();
  });
});

describe("createOrder", () => {
  it("uses DB price not client price", async () => {
    const r = await createOrder(db, await input(), "1.1.1.1");
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.number).toBe(1001);
    const [o] = await db.select().from(orders).where(eq(orders.id, r.number));
    expect(o!.subtotalCents).toBe(7200);
    expect(o!.shippingCents).toBe(0);
    expect(o!.totalCents).toBe(7200);
    expect(r.whatsappUrl.startsWith("https://wa.me/584141234567?text=")).toBe(true);
    expect(new URL(r.whatsappUrl).searchParams.get("text")).toBe(o!.whatsappText);
    expect(r.token).toMatch(/^[0-9a-f]{32}$/);
  });

  it("rejects sold-out size and reports line", async () => {
    const { sweater } = await ids();
    await db
      .update(productSizes)
      .set({ soldOut: true })
      .where(eq(productSizes.id, sweater.sizes.find((s) => s.label === "1-2A")!.id));
    const r = await createOrder(db, await input(), "1.1.1.1");
    expect(r).toEqual({
      ok: false,
      code: "LINES_CHANGED",
      lines: [{ productId: sweater.id, size: "1-2A", reason: "sold_out" }],
    });
    expect(await orderCount()).toBe(0);
  });

  it("rejects archived or inactive product as gone", async () => {
    const { sweater } = await ids();
    await db.update(products).set({ archivedAt: new Date() }).where(eq(products.id, sweater.id));
    const r = await createOrder(db, await input(), "1.1.1.1");
    expect(r).toMatchObject({
      ok: false,
      code: "LINES_CHANGED",
      lines: [{ productId: sweater.id, reason: "gone" }],
    });
  });

  it("requires fields for the delivery method", async () => {
    const { agency } = await ids();
    const r = await createOrder(
      db,
      await input({ deliveryMethodId: agency.id, state: "Carabobo" }),
      "1.1.1.1",
    );
    expect(r).toEqual({ ok: false, code: "INVALID", fields: ["city", "idNumber", "agencyOffice"] });
  });

  it("refuses when WhatsApp number is empty", async () => {
    db = await seededDb({ whatsapp: "" });
    const r = await createOrder(db, await input(), "1.1.1.1");
    expect(r).toEqual({ ok: false, code: "STORE_NOT_CONFIGURED" });
    expect(await orderCount()).toBe(0);
  });

  it("null delivery cost gives shippingCents null and total = subtotal", async () => {
    const { local } = await ids();
    const r = await createOrder(
      db,
      await input({
        deliveryMethodId: local.id,
        state: "Lara",
        city: "Barquisimeto",
        address: "Calle 5",
      }),
      "1.1.1.1",
    );
    if (!r.ok) throw new Error(r.code);
    const [o] = await db.select().from(orders).where(eq(orders.id, r.number));
    expect(o!.shippingCents).toBeNull();
    expect(o!.totalCents).toBe(o!.subtotalCents);
    expect(o!.whatsappText).toContain("Envío: a convenir");
  });

  it("snapshots names so renaming product later does not change order", async () => {
    const r = await createOrder(db, await input(), "1.1.1.1");
    if (!r.ok) throw new Error(r.code);
    const { sweater } = await ids();
    await db
      .update(products)
      .set({ name: "Otro nombre", priceCents: 9999 })
      .where(eq(products.id, sweater.id));
    const summary = await getOrderByToken(db, r.token);
    expect(summary!.items[0]).toEqual({
      name: "Suéter de punto menta",
      size: "1-2A",
      qty: 2,
      lineTotalCents: 7200,
    });
  });

  it("getOrderByToken has no customer PII", async () => {
    const r = await createOrder(db, await input({ idNumber: "12345678" }), "1.1.1.1");
    if (!r.ok) throw new Error(r.code);
    const summary = await getOrderByToken(db, r.token);
    const json = JSON.stringify(summary);
    for (const pii of ["María", "0414", "12345678", "wa.me"]) expect(json).not.toContain(pii);
    expect(summary!.paymentInstructions).toContain("Pago Móvil");
    expect(await getOrderByToken(db, "0".repeat(32))).toBeNull();
  });

  it("honeypot filled → INVALID and nothing saved", async () => {
    const r = await createOrder(db, await input({ website: "http://spam" }), "1.1.1.1");
    expect(r).toMatchObject({ ok: false, code: "INVALID" });
    expect(await orderCount()).toBe(0);
  });

  it("price changed since the customer saw it → LINES_CHANGED price_changed, nothing saved", async () => {
    const { sweater } = await ids();
    await db.update(products).set({ priceCents: 3900 }).where(eq(products.id, sweater.id));
    const r = await createOrder(
      db,
      await input({
        lines: [{ productId: sweater.id, size: "1-2A", qty: 2, unitPriceCents: 3600 }],
      }),
      "1.1.1.1",
    );
    expect(r).toEqual({
      ok: false,
      code: "LINES_CHANGED",
      lines: [{ productId: sweater.id, size: "1-2A", reason: "price_changed" }],
    });
    expect(await orderCount()).toBe(0);
  });

  it("delivery cost changed since the customer saw it → LINES_CHANGED with shippingChanged", async () => {
    const { pickup } = await ids();
    await db
      .update(deliveryMethods)
      .set({ costCents: 200 })
      .where(eq(deliveryMethods.id, pickup.id));
    const r = await createOrder(db, await input({ expectedShippingCents: 0 }), "1.1.1.1");
    expect(r).toEqual({ ok: false, code: "LINES_CHANGED", lines: [], shippingChanged: true });
  });

  it("failed attempts don't use up the order rate limit (shared carrier IPs)", async () => {
    for (let i = 0; i < 12; i++) await createOrder(db, await input({ phone: "123" }), "7.7.7.7");
    expect((await createOrder(db, await input(), "7.7.7.7")).ok).toBe(true);
  });

  it("rate limit: 11th order in an hour from same IP → RATE_LIMITED", async () => {
    for (let i = 0; i < 10; i++)
      expect((await createOrder(db, await input(), "9.9.9.9")).ok).toBe(true);
    expect(await createOrder(db, await input(), "9.9.9.9")).toEqual({
      ok: false,
      code: "RATE_LIMITED",
    });
    expect((await createOrder(db, await input(), "8.8.8.8")).ok).toBe(true);
  });
});
