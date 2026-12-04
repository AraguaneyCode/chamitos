import { and, count, desc, eq, gte, inArray, lt, sql, sum } from "drizzle-orm";

import { SALES_STATUSES, type AdminOrderListItem } from "@/shared/types";
import type { Db } from "../db/client.server";
import { orderItems, orders } from "../db/schema";
import { listOrders } from "./admin-orders.server";

/** Venezuela is UTC−4 all year (no DST). */
const OFFSET_MS = 4 * 3600_000;
const DAY = 86400_000;
const localDay = (d: Date) => new Date(d.getTime() - OFFSET_MS).toISOString().slice(0, 10);
/** UTC instant of 00:00 Caracas time for the given Caracas calendar date (YYYY-MM-DD). */
const startOfLocalDay = (ymd: string) => new Date(`${ymd}T00:00:00Z`).getTime() + OFFSET_MS;

export type Dashboard = {
  newOrders: number;
  toConfirm: number;
  monthSalesCents: number;
  monthOrders: number;
  avgTicketCents: number;
  daily: { date: string; totalCents: number }[];
  bestSellers: { name: string; qty: number }[];
  latest: AdminOrderListItem[];
};

export async function getDashboard(db: Db, now: Date): Promise<Dashboard> {
  const today = localDay(now);
  const monthStart = new Date(startOfLocalDay(`${today.slice(0, 7)}-01`));
  const windowStart = new Date(startOfLocalDay(today) - 29 * DAY);
  const isSale = inArray(orders.status, SALES_STATUSES);

  const [[newRow], [confirmRow], [monthRow], recent, best, latest] = await Promise.all([
    db.select({ n: count() }).from(orders).where(eq(orders.status, "nuevo")),
    db
      .select({ n: count() })
      .from(orders)
      .where(and(eq(orders.status, "nuevo"), lt(orders.createdAt, new Date(now.getTime() - DAY)))),
    db
      .select({ total: sum(orders.totalCents), n: count() })
      .from(orders)
      .where(and(isSale, gte(orders.createdAt, monthStart))),
    db
      .select({ createdAt: orders.createdAt, totalCents: orders.totalCents })
      .from(orders)
      .where(and(isSale, gte(orders.createdAt, windowStart))),
    db
      .select({ name: orderItems.productName, qty: sql<string>`SUM(${orderItems.qty})` })
      .from(orderItems)
      .innerJoin(orders, eq(orders.id, orderItems.orderId))
      .where(and(isSale, gte(orders.createdAt, windowStart)))
      .groupBy(orderItems.productName)
      .orderBy(desc(sql`SUM(${orderItems.qty})`))
      .limit(5),
    listOrders(db, {}),
  ]);

  const byDay = new Map<string, number>();
  for (const r of recent)
    byDay.set(localDay(r.createdAt), (byDay.get(localDay(r.createdAt)) ?? 0) + r.totalCents);
  const daily = Array.from({ length: 30 }, (_, i) => {
    const date = localDay(new Date(startOfLocalDay(today) + OFFSET_MS - (29 - i) * DAY));
    return { date, totalCents: byDay.get(date) ?? 0 };
  });

  const monthSalesCents = Number(monthRow?.total ?? 0);
  const monthOrders = monthRow?.n ?? 0;
  return {
    newOrders: newRow?.n ?? 0,
    toConfirm: confirmRow?.n ?? 0,
    monthSalesCents,
    monthOrders,
    avgTicketCents: monthOrders ? Math.round(monthSalesCents / monthOrders) : 0,
    daily,
    bestSellers: best.map((b) => ({ name: b.name, qty: Number(b.qty) })),
    latest: latest.items.slice(0, 5),
  };
}
