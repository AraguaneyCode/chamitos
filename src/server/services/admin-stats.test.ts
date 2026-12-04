import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import type { Db } from "../db/client.server";
import { orders } from "../db/schema";
import { placeOrder, seededDb } from "../test/store";
import { getDashboard } from "./admin-stats.server";

let db: Db;
const NOW = new Date("2026-12-20T15:00:00Z");

beforeEach(async () => {
  db = await seededDb();
});

async function order(
  at: string,
  status: (typeof orders.$inferSelect)["status"],
  shippingCents: number | null = null,
) {
  const n = await placeOrder(db);
  const [o] = await db.select().from(orders).where(eq(orders.id, n));
  await db
    .update(orders)
    .set({
      createdAt: new Date(at),
      status,
      shippingCents,
      totalCents: o!.subtotalCents + (shippingCents ?? 0),
    })
    .where(eq(orders.id, n));
  return n;
}

describe("getDashboard", () => {
  it("cancelled and nuevo orders excluded from sales; month sales includes shipping", async () => {
    await order("2026-12-10T12:00:00Z", "pagado", 500); // 7200 + 500
    await order("2026-12-11T12:00:00Z", "entregado"); // 7200
    await order("2026-12-12T12:00:00Z", "cancelado");
    await order("2026-12-13T12:00:00Z", "nuevo");
    await order("2026-11-28T12:00:00Z", "pagado"); // previous month
    const d = await getDashboard(db, NOW);
    expect(d.monthSalesCents).toBe(7700 + 7200);
    expect(d.monthOrders).toBe(2);
    expect(d.avgTicketCents).toBe(Math.round((7700 + 7200) / 2));
    expect(d.newOrders).toBe(1);
  });

  it("toConfirm = nuevo orders older than 24h", async () => {
    await order("2026-12-20T10:00:00Z", "nuevo");
    await order("2026-12-18T10:00:00Z", "nuevo");
    expect((await getDashboard(db, NOW)).toConfirm).toBe(1);
  });

  it("daily has 30 zero-filled entries in Caracas time", async () => {
    await order("2026-12-04T03:30:00Z", "pagado"); // 2026-12-03 23:30 in Caracas
    const d = await getDashboard(db, new Date("2026-12-10T15:00:00Z"));
    expect(d.daily).toHaveLength(30);
    expect(d.daily.at(-1)!.date).toBe("2026-12-10");
    expect(d.daily.find((x) => x.date === "2026-12-03")!.totalCents).toBe(7200);
    expect(d.daily.find((x) => x.date === "2026-12-04")!.totalCents).toBe(0);
  });

  it("best sellers and latest orders", async () => {
    await order("2026-12-15T12:00:00Z", "enviado");
    await order("2026-12-16T12:00:00Z", "pagado");
    const d = await getDashboard(db, NOW);
    expect(d.bestSellers[0]).toEqual({ name: "Suéter de punto menta", qty: 4 });
    expect(d.latest).toHaveLength(2);
  });
});
