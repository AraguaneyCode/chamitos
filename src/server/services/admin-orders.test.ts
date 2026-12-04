import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import type { Db } from "../db/client.server";
import { orders } from "../db/schema";
import { placeOrder, seededDb } from "../test/store";
import { countNewOrders } from "./admin-orders.server";

let db: Db;
beforeEach(async () => {
  db = await seededDb();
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
