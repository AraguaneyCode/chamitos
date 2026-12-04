import { asc, count, eq } from "drizzle-orm";

import {
  deliveryMethodInputSchema,
  paymentMethodInputSchema,
  type DeliveryMethodInput,
  type PaymentMethodInput,
} from "@/shared/product";
import type { Db } from "../db/client.server";
import { deliveryMethods, orders, paymentMethods } from "../db/schema";

export type AdminDeliveryMethod = typeof deliveryMethods.$inferSelect;
export type AdminPaymentMethod = typeof paymentMethods.$inferSelect;

export const listDeliveryMethods = (db: Db) =>
  db
    .select()
    .from(deliveryMethods)
    .orderBy(asc(deliveryMethods.sortOrder), asc(deliveryMethods.id));
export const listPaymentMethods = (db: Db) =>
  db.select().from(paymentMethods).orderBy(asc(paymentMethods.sortOrder), asc(paymentMethods.id));

export async function saveDeliveryMethod(
  db: Db,
  raw: DeliveryMethodInput,
): Promise<AdminDeliveryMethod> {
  const { id, ...values } = deliveryMethodInputSchema.parse(raw);
  let rowId = id;
  if (rowId) await db.update(deliveryMethods).set(values).where(eq(deliveryMethods.id, rowId));
  else
    [{ id: rowId }] = (await db
      .insert(deliveryMethods)
      .values({ ...values, sortOrder: 999 })
      .$returningId()) as [{ id: number }];
  return (await db.select().from(deliveryMethods).where(eq(deliveryMethods.id, rowId!)))[0]!;
}

export async function savePaymentMethod(
  db: Db,
  raw: PaymentMethodInput,
): Promise<AdminPaymentMethod> {
  const { id, ...values } = paymentMethodInputSchema.parse(raw);
  let rowId = id;
  if (rowId) await db.update(paymentMethods).set(values).where(eq(paymentMethods.id, rowId));
  else
    [{ id: rowId }] = (await db
      .insert(paymentMethods)
      .values({ ...values, sortOrder: 999 })
      .$returningId()) as [{ id: number }];
  return (await db.select().from(paymentMethods).where(eq(paymentMethods.id, rowId!)))[0]!;
}

/** Methods referenced by past orders can't be deleted (orders keep the link); deactivate them instead. */
export async function deleteDeliveryMethod(
  db: Db,
  id: number,
): Promise<{ ok: true } | { ok: false; code: "IN_USE" }> {
  const [{ n }] = (await db
    .select({ n: count() })
    .from(orders)
    .where(eq(orders.deliveryMethodId, id))) as [{ n: number }];
  if (n) return { ok: false, code: "IN_USE" };
  await db.delete(deliveryMethods).where(eq(deliveryMethods.id, id));
  return { ok: true };
}

export async function deletePaymentMethod(
  db: Db,
  id: number,
): Promise<{ ok: true } | { ok: false; code: "IN_USE" }> {
  const [{ n }] = (await db
    .select({ n: count() })
    .from(orders)
    .where(eq(orders.paymentMethodId, id))) as [{ n: number }];
  if (n) return { ok: false, code: "IN_USE" };
  await db.delete(paymentMethods).where(eq(paymentMethods.id, id));
  return { ok: true };
}

async function reorder(
  db: Db,
  table: typeof deliveryMethods | typeof paymentMethods,
  ids: number[],
) {
  await db.transaction(async (tx) => {
    for (const [i, id] of ids.entries())
      await tx.update(table).set({ sortOrder: i }).where(eq(table.id, id));
  });
}
export const reorderDeliveryMethods = (db: Db, ids: number[]) => reorder(db, deliveryMethods, ids);
export const reorderPaymentMethods = (db: Db, ids: number[]) => reorder(db, paymentMethods, ids);
