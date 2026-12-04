import { eq, sql } from "drizzle-orm";

import type { Db } from "../db/client.server";
import { rateLimits } from "../db/schema";

/**
 * Fixed-window counter stored in MySQL (serverless instances share no memory).
 * Returns true when the call is allowed.
 */
export async function hitRateLimit(
  db: Db,
  key: string,
  limit: number,
  windowSec: number,
): Promise<boolean> {
  const now = new Date();
  const cutoff = new Date(now.getTime() - windowSec * 1000);
  // `count` is assigned before `window_start`, so both IFs read the old window_start.
  await db.execute(sql`
    INSERT INTO ${rateLimits} (\`key\`, window_start, count) VALUES (${key}, ${now}, 1)
    ON DUPLICATE KEY UPDATE
      count = IF(window_start <= ${cutoff}, 1, count + 1),
      window_start = IF(window_start <= ${cutoff}, ${now}, window_start)`);
  const [row] = await db
    .select({ count: rateLimits.count })
    .from(rateLimits)
    .where(eq(rateLimits.key, key));
  return (row?.count ?? 0) <= limit;
}

/** Read-only check: would the next hit exceed the limit? (Pair with hitRateLimit on success.) */
export async function isRateLimited(
  db: Db,
  key: string,
  limit: number,
  windowSec: number,
): Promise<boolean> {
  const [row] = await db.select().from(rateLimits).where(eq(rateLimits.key, key));
  if (!row) return false;
  const windowOpen = row.windowStart.getTime() > Date.now() - windowSec * 1000;
  return windowOpen && row.count >= limit;
}
