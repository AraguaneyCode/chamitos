import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { createTestDb } from "../test/db";
import type { Db } from "./client.server";
import { deliveryMethods, orders, paymentMethods } from "./schema";

let db: Db;
let reset: () => Promise<void>;

beforeAll(async () => {
  ({ db, reset } = await createTestDb());
});
beforeEach(() => reset());

describe("schema", () => {
  it("first order gets number 1001", async () => {
    const [dm] = await db.insert(deliveryMethods).values({ name: "Retiro" }).$returningId();
    const [pm] = await db
      .insert(paymentMethods)
      .values({ name: "Zelle", instructions: "" })
      .$returningId();
    const [order] = await db
      .insert(orders)
      .values({
        publicToken: "a".repeat(32),
        customerName: "María",
        customerPhone: "04141234567",
        deliveryMethodId: dm!.id,
        deliveryMethodName: "Retiro",
        paymentMethodId: pm!.id,
        paymentMethodName: "Zelle",
        subtotalCents: 100,
        totalCents: 100,
        whatsappText: "x",
      })
      .$returningId();
    expect(order!.id).toBe(1001);
  });
});
