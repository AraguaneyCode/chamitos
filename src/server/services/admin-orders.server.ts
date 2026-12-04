import { and, asc, count, desc, eq, inArray, like, or, sql, type SQL } from "drizzle-orm";

import type { AdminOrderDetail, AdminOrderListItem, Json, OrderStatus } from "@/shared/types";
import type { Db } from "../db/client.server";
import { adminUsers, orderEvents, orderItems, orders } from "../db/schema";

const PAGE_SIZE = 30;

export async function countNewOrders(db: Db): Promise<number> {
  const [row] = await db.select({ n: count() }).from(orders).where(eq(orders.status, "nuevo"));
  return row?.n ?? 0;
}

export type OrderFilters = {
  q?: string | undefined;
  status?: OrderStatus | undefined;
  page?: number | undefined;
};

export async function listOrders(
  db: Db,
  f: OrderFilters,
): Promise<{ items: AdminOrderListItem[]; total: number }> {
  const where: SQL[] = [];
  if (f.status) where.push(eq(orders.status, f.status));
  const q = f.q?.trim();
  if (q) {
    const digits = q.replace(/\D/g, "");
    const conds: SQL[] = [like(orders.customerName, `%${q}%`)];
    if (/^\d+$/.test(q) && q.length <= 9) conds.push(eq(orders.id, Number(q)));
    // Match phone digits regardless of how they were typed ("0414-123 4567" vs "4141234567").
    if (digits.length >= 4)
      conds.push(sql`REGEXP_REPLACE(${orders.customerPhone}, '[^0-9]', '') LIKE ${`%${digits}%`}`);
    where.push(or(...conds)!);
  }
  const cond = where.length ? and(...where) : undefined;
  const page = Math.max(1, f.page ?? 1);
  const [rows, [totalRow]] = await Promise.all([
    db
      .select({
        number: orders.id,
        status: orders.status,
        customerName: orders.customerName,
        customerPhone: orders.customerPhone,
        totalCents: orders.totalCents,
        createdAt: orders.createdAt,
        // Qualified by hand: drizzle renders single-table columns unqualified, which would bind to order_items.id here.
        itemCount: sql<number>`(SELECT COALESCE(SUM(oi.qty), 0) FROM order_items oi WHERE oi.order_id = \`orders\`.\`id\`)`,
      })
      .from(orders)
      .where(cond)
      .orderBy(desc(orders.id))
      .limit(PAGE_SIZE)
      .offset((page - 1) * PAGE_SIZE),
    db.select({ n: count() }).from(orders).where(cond),
  ]);
  return {
    total: totalRow?.n ?? 0,
    items: rows.map((r) => ({
      ...r,
      itemCount: Number(r.itemCount),
      createdAt: r.createdAt.toISOString(),
    })),
  };
}

export async function getOrder(db: Db, number: number): Promise<AdminOrderDetail | null> {
  const o = await db.query.orders.findFirst({
    where: eq(orders.id, number),
    with: { items: { orderBy: [asc(orderItems.id)] }, events: { orderBy: [asc(orderEvents.id)] } },
  });
  if (!o) return null;
  const adminIds = [
    ...new Set(o.events.map((e) => e.adminUserId).filter((x): x is number => x !== null)),
  ];
  const admins = adminIds.length
    ? await db
        .select({ id: adminUsers.id, name: adminUsers.name })
        .from(adminUsers)
        .where(inArray(adminUsers.id, adminIds))
    : [];
  const nameOf = new Map(admins.map((a) => [a.id, a.name]));
  return {
    number: o.id,
    status: o.status,
    customerName: o.customerName,
    customerPhone: o.customerPhone,
    totalCents: o.totalCents,
    itemCount: o.items.reduce((a, i) => a + i.qty, 0),
    createdAt: o.createdAt.toISOString(),
    idNumber: o.idNumber,
    state: o.state,
    city: o.city,
    address: o.address,
    reference: o.reference,
    agencyOffice: o.agencyOffice,
    deliveryMethodName: o.deliveryMethodName,
    paymentMethodName: o.paymentMethodName,
    customerNote: o.customerNote,
    internalNote: o.internalNote,
    subtotalCents: o.subtotalCents,
    shippingCents: o.shippingCents,
    whatsappText: o.whatsappText,
    items: o.items.map((i) => ({
      id: i.id,
      productId: i.productId,
      name: i.productName,
      size: i.sizeLabel,
      unitPriceCents: i.unitPriceCents,
      qty: i.qty,
      lineTotalCents: i.lineTotalCents,
    })),
    events: o.events.map((e) => ({
      id: e.id,
      type: e.type,
      data: e.data as { [key: string]: Json },
      adminName: e.adminUserId ? (nameOf.get(e.adminUserId) ?? null) : null,
      at: e.at.toISOString(),
    })),
  };
}

export async function setStatus(
  db: Db,
  number: number,
  to: OrderStatus,
  adminId: number,
): Promise<void> {
  await db.transaction(async (tx) => {
    const [o] = await tx
      .select({ status: orders.status })
      .from(orders)
      .where(eq(orders.id, number))
      .for("update");
    if (!o) throw new Error("NOT_FOUND");
    if (o.status === to) return;
    await tx.update(orders).set({ status: to }).where(eq(orders.id, number));
    await tx.insert(orderEvents).values({
      orderId: number,
      type: "status",
      data: { from: o.status, to },
      adminUserId: adminId,
    });
  });
}

export type OrderPatch = {
  shippingCents?: number | null | undefined;
  items?: { id: number; qty: number }[] | undefined;
  removeItemIds?: number[] | undefined;
  internalNote?: string | undefined;
};

/** Owner edits after the WhatsApp conversation. Totals are recomputed; each change is logged. */
export async function updateOrder(
  db: Db,
  number: number,
  patch: OrderPatch,
  adminId: number,
): Promise<AdminOrderDetail> {
  await db.transaction(async (tx) => {
    const [o] = await tx.select().from(orders).where(eq(orders.id, number)).for("update");
    if (!o) throw new Error("NOT_FOUND");
    const items = await tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, number))
      .orderBy(asc(orderItems.id));
    const snapshot = () =>
      items.map((i) => ({ id: i.id, name: i.productName, size: i.sizeLabel, qty: i.qty }));
    const before = snapshot();

    const remove = new Set(patch.removeItemIds ?? []);
    const qtyById = new Map((patch.items ?? []).map((i) => [i.id, i.qty]));
    let itemsChanged = false;
    for (const it of items) {
      if (remove.has(it.id)) continue;
      const qty = qtyById.get(it.id);
      if (qty !== undefined && qty !== it.qty) {
        if (!Number.isInteger(qty) || qty < 1 || qty > 99) throw new Error("INVALID_QTY");
        it.qty = qty;
        it.lineTotalCents = it.unitPriceCents * qty;
        await tx
          .update(orderItems)
          .set({ qty, lineTotalCents: it.lineTotalCents })
          .where(eq(orderItems.id, it.id));
        itemsChanged = true;
      }
    }
    const kept = items.filter((i) => !remove.has(i.id));
    if (kept.length === 0) throw new Error("LAST_ITEM");
    if (kept.length !== items.length) {
      await tx
        .delete(orderItems)
        .where(and(eq(orderItems.orderId, number), inArray(orderItems.id, [...remove])));
      itemsChanged = true;
    }

    const shippingCents = patch.shippingCents !== undefined ? patch.shippingCents : o.shippingCents;
    if (shippingCents !== null && (!Number.isInteger(shippingCents) || shippingCents < 0))
      throw new Error("INVALID_SHIPPING");
    const subtotalCents = kept.reduce((a, i) => a + i.lineTotalCents, 0);
    const totalCents = subtotalCents + (shippingCents ?? 0);
    await tx
      .update(orders)
      .set({
        subtotalCents,
        shippingCents,
        totalCents,
        ...(patch.internalNote !== undefined ? { internalNote: patch.internalNote || null } : {}),
      })
      .where(eq(orders.id, number));

    const events: (typeof orderEvents.$inferInsert)[] = [];
    if (itemsChanged) {
      const after = kept.map((i) => ({
        id: i.id,
        name: i.productName,
        size: i.sizeLabel,
        qty: i.qty,
      }));
      events.push({
        orderId: number,
        type: "items",
        data: { before, after, totalBefore: o.totalCents, totalAfter: totalCents },
        adminUserId: adminId,
      });
    }
    if (patch.shippingCents !== undefined && patch.shippingCents !== o.shippingCents) {
      events.push({
        orderId: number,
        type: "shipping",
        data: { before: o.shippingCents, after: shippingCents },
        adminUserId: adminId,
      });
    }
    if (patch.internalNote !== undefined && (patch.internalNote || null) !== o.internalNote) {
      events.push({ orderId: number, type: "note", data: {}, adminUserId: adminId });
    }
    if (events.length) await tx.insert(orderEvents).values(events);
  });
  return (await getOrder(db, number))!;
}
