import { beforeEach, describe, expect, it } from "vitest";

import type { Db } from "../db/client.server";
import { placeOrder, seededDb } from "../test/store";
import {
  deleteDeliveryMethod,
  deletePaymentMethod,
  listDeliveryMethods,
  listPaymentMethods,
  reorderDeliveryMethods,
  saveDeliveryMethod,
  savePaymentMethod,
} from "./admin-methods.server";
import { getSiteShell } from "./catalog.server";

let db: Db;
beforeEach(async () => {
  db = await seededDb();
});

const flags = {
  asksLocation: false,
  asksAddress: false,
  asksIdNumber: false,
  asksAgencyOffice: false,
};

describe("delivery methods", () => {
  it("delete method used by an order → IN_USE; unused → deleted", async () => {
    await placeOrder(db); // uses the first delivery method
    const [used, unused] = await listDeliveryMethods(db);
    expect(await deleteDeliveryMethod(db, used!.id)).toEqual({ ok: false, code: "IN_USE" });
    expect(await deleteDeliveryMethod(db, unused!.id)).toEqual({ ok: true });
  });

  it("deactivated method not in SiteShell", async () => {
    const [m] = await listDeliveryMethods(db);
    await saveDeliveryMethod(db, { ...m!, active: false });
    expect((await getSiteShell(db)).deliveryMethods.some((x) => x.id === m!.id)).toBe(false);
  });

  it('cost null round-trips as "a convenir"', async () => {
    const m = await saveDeliveryMethod(db, {
      name: "Moto",
      description: "",
      costCents: null,
      ...flags,
      asksAddress: true,
      active: true,
    });
    expect(m.costCents).toBeNull();
    expect((await getSiteShell(db)).deliveryMethods.find((x) => x.id === m.id)).toMatchObject({
      costCents: null,
      asksAddress: true,
    });
  });

  it("reorders", async () => {
    const ids = (await listDeliveryMethods(db)).map((m) => m.id).reverse();
    await reorderDeliveryMethods(db, ids);
    expect((await listDeliveryMethods(db)).map((m) => m.id)).toEqual(ids);
  });
});

describe("payment methods", () => {
  it("create, IN_USE protection", async () => {
    const p = await savePaymentMethod(db, {
      name: "Binance",
      instructions: "Pay ID 123",
      active: true,
    });
    expect((await listPaymentMethods(db)).some((x) => x.id === p.id)).toBe(true);
    await placeOrder(db);
    const [first] = await listPaymentMethods(db);
    expect(await deletePaymentMethod(db, first!.id)).toEqual({ ok: false, code: "IN_USE" });
    expect(await deletePaymentMethod(db, p.id)).toEqual({ ok: true });
  });
});
