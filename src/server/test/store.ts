import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";

import type { Db } from "../db/client.server";
import { deliveryMethods, paymentMethods, products, settings } from "../db/schema";
import { createOrder } from "../services/orders.server";
import { seed } from "../services/seed.server";
import { createLocalStorage } from "../storage/local.server";
import { createTestDb } from "./db";

/** Fresh test DB loaded with the seed store; WhatsApp number set unless told otherwise. */
export async function seededDb(opts: { whatsapp?: string } = {}): Promise<Db> {
  const { db, reset } = await createTestDb();
  await reset();
  const dir = await mkdtemp(path.join(tmpdir(), "kidloo-test-"));
  await seed(db, createLocalStorage(dir, "secret-secret-secret"), "seed/images");
  await db
    .update(settings)
    .set({ whatsappNumber: opts.whatsapp ?? "584141234567" })
    .where(eq(settings.id, 1));
  return db;
}

/** Places a valid order (2× suéter menta, first delivery method) and returns its number. */
export async function placeOrder(db: Db, over: Record<string, unknown> = {}) {
  const [dm] = await db.select().from(deliveryMethods).orderBy(deliveryMethods.sortOrder).limit(1);
  const [pm] = await db.select().from(paymentMethods).limit(1);
  const p = await db.query.products.findFirst({ where: eq(products.slug, "sueter-punto-menta") });
  const r = await createOrder(
    db,
    {
      name: "María Pérez",
      phone: "0414-123 4567",
      deliveryMethodId: dm!.id,
      paymentMethodId: pm!.id,
      lines: [{ productId: p!.id, size: "1-2A", qty: 2 }],
      ...over,
    },
    `ip-${Math.random()}`,
  );
  if (!r.ok) throw new Error(r.code);
  return r.number;
}
