import type { Db } from "../db/client.server";
import { subscribers } from "../db/schema";
import { hitRateLimit } from "./rate-limit.server";

export async function subscribeEmail(db: Db, email: string, ip: string): Promise<{ ok: boolean }> {
  if (!(await hitRateLimit(db, `subscribe:${ip}`, 5, 3600))) return { ok: false };
  await db.insert(subscribers).values({ email }).onDuplicateKeyUpdate({ set: { email } });
  return { ok: true };
}
