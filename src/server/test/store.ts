import { mkdtemp } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";

import type { Db } from "../db/client.server";
import { settings } from "../db/schema";
import { seed } from "../services/seed.server";
import { createLocalStorage } from "../storage/local.server";
import { createTestDb } from "./db";

/** Fresh test DB loaded with the seed store; WhatsApp number set unless told otherwise. */
export async function seededDb(opts: { whatsapp?: string } = {}): Promise<Db> {
  const { db, reset } = await createTestDb();
  await reset();
  const dir = await mkdtemp(path.join(tmpdir(), "kidloo-test-"));
  await seed(db, createLocalStorage(dir, "secret-secret-secret"), "seed/images");
  await db.update(settings).set({ whatsappNumber: opts.whatsapp ?? "584141234567" }).where(eq(settings.id, 1));
  return db;
}
