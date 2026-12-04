import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import type { Db } from "../db/client.server";
import { adminUsers, deliveryMethods, orders } from "../db/schema";
import { placeOrder, seededDb } from "../test/store";
import {
  countNewOrders,
  getOrder,
  listOrders,
  setStatus,
  updateOrder,
} from "./admin-orders.server";
import { createOrResetOwner } from "./seed.server";

let db: Db;
let adminId: number;
beforeEach(async () => {
  db = await seededDb();
  await createOrResetOwner(db, "o@k.test", "Dueña", "contraseña-1234");
  adminId = (await db.select().from(adminUsers))[0]!.id;
});

describe("countNewOrders", () => {
  it("counts only orders in status nuevo", async () => {
    await placeOrder(db);
    const n2 = await placeOrder(db);
    expect(await countNewOrders(db)).toBe(2);
    await db.update(orders).set({ status: "pagado" }).where(eq(orders.id, n2));
    expect(await countNewOrders(db)).toBe(1);
  });
});

describe("listOrders", () => {
  it("lists newest first, filters by status, searches by number/name/phone digits", async () => {
    const a = await placeOrder(db);
    const b = await placeOrder(db, { name: "José Rodríguez", phone: "0212-555 1234" });
    await setStatus(db, a, "pagado", adminId);
    const all = await listOrders(db, {});
    expect(all.total).toBe(2);
    expect(all.items.map((o) => o.number)).toEqual([b, a]);
    expect(all.items[1]).toMatchObject({
      status: "pagado",
      customerName: "María Pérez",
      totalCents: 7200,
      itemCount: 2,
    });
    expect((await listOrders(db, { status: "pagado" })).items.map((o) => o.number)).toEqual([a]);
    expect((await listOrders(db, { q: "4141234567" })).items.map((o) => o.number)).toEqual([a]);
    expect((await listOrders(db, { q: "josé" })).items.map((o) => o.number)).toEqual([b]);
    expect((await listOrders(db, { q: String(b) })).items.map((o) => o.number)).toEqual([b]);
  });
});

describe("setStatus", () => {
  it("any status can move to any other and logs event", async () => {
    const n = await placeOrder(db);
    await setStatus(db, n, "entregado", adminId);
    await setStatus(db, n, "nuevo", adminId);
    await setStatus(db, n, "cancelado", adminId);
    const o = await getOrder(db, n);
    expect(o!.status).toBe("cancelado");
    expect(o!.events.map((e) => e.data)).toEqual([
      { from: "nuevo", to: "entregado" },
      { from: "entregado", to: "nuevo" },
      { from: "nuevo", to: "cancelado" },
    ]);
    expect(o!.events[0]!.adminName).toBe("Dueña");
  });
  it("same status is a no-op", async () => {
    const n = await placeOrder(db);
    await setStatus(db, n, "nuevo", adminId);
    expect((await getOrder(db, n))!.events).toHaveLength(0);
  });
});

describe("updateOrder", () => {
  it("setting shipping recomputes total", async () => {
    const [local] = await db
      .select()
      .from(deliveryMethods)
      .where(eq(deliveryMethods.name, "Delivery local"));
    const n = await placeOrder(db, {
      deliveryMethodId: local!.id,
      state: "Lara",
      city: "Barquisimeto",
      address: "Calle 5",
    });
    expect((await getOrder(db, n))!.shippingCents).toBeNull();
    const o = await updateOrder(db, n, { shippingCents: 350 }, adminId);
    expect(o.shippingCents).toBe(350);
    expect(o.totalCents).toBe(7200 + 350);
    expect(o.events.at(-1)).toMatchObject({ type: "shipping", data: { before: null, after: 350 } });
  });

  it("qty change recomputes line and totals", async () => {
    const n = await placeOrder(db);
    const item = (await getOrder(db, n))!.items[0]!;
    const o = await updateOrder(db, n, { items: [{ id: item.id, qty: 3 }] }, adminId);
    expect(o.items[0]).toMatchObject({ qty: 3, lineTotalCents: 10800 });
    expect(o.subtotalCents).toBe(10800);
    expect(o.totalCents).toBe(10800);
    expect(o.events.at(-1)?.type).toBe("items");
  });

  it("cannot remove last item", async () => {
    const n = await placeOrder(db);
    const item = (await getOrder(db, n))!.items[0]!;
    await expect(updateOrder(db, n, { removeItemIds: [item.id] }, adminId)).rejects.toThrow(
      "LAST_ITEM",
    );
  });

  it("whatsappText unchanged after edits; internal note saved", async () => {
    const n = await placeOrder(db);
    const before = (await getOrder(db, n))!.whatsappText;
    const item = (await getOrder(db, n))!.items[0]!;
    const o = await updateOrder(
      db,
      n,
      { items: [{ id: item.id, qty: 5 }], shippingCents: 100, internalNote: "Pagó por Zelle" },
      adminId,
    );
    expect(o.whatsappText).toBe(before);
    expect(o.internalNote).toBe("Pagó por Zelle");
  });
});
