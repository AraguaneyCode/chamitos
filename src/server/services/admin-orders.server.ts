import { count, eq } from "drizzle-orm";

import type { Db } from "../db/client.server";
import { orders } from "../db/schema";

export async function countNewOrders(db: Db): Promise<number> {
  const [row] = await db.select({ n: count() }).from(orders).where(eq(orders.status, "nuevo"));
  return row?.n ?? 0;
}
