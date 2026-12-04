import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { count, eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { CONTENT_KEYS } from "@/shared/content";
import type { Db } from "../db/client.server";
import { adminUsers, content, products } from "../db/schema";
import { createLocalStorage } from "../storage/local.server";
import { createTestDb } from "../test/db";
import { createOrResetOwner, seed } from "./seed.server";

let db: Db;
let dir: string;

beforeAll(async () => {
  const t = await createTestDb();
  db = t.db;
  await t.reset();
  dir = await mkdtemp(path.join(tmpdir(), "kidloo-seed-"));
});
afterAll(() => rm(dir, { recursive: true, force: true }));

describe("seed", () => {
  it("loads catalog and content, idempotently", async () => {
    const storage = createLocalStorage(dir, "secret-secret-secret");
    await seed(db, storage, "seed/images");
    const all = await db.query.products.findMany({ with: { images: true, sizes: true } });
    expect(all).toHaveLength(8);
    for (const p of all) {
      expect(p.images.length).toBeGreaterThan(0);
      expect(p.sizes.length).toBeGreaterThan(0);
    }
    const keys = (await db.select({ key: content.key }).from(content)).map((r) => r.key).sort();
    expect(keys).toEqual([...CONTENT_KEYS].sort());
    const hero = await db.query.content.findFirst({ where: eq(content.key, "home.hero") });
    expect((hero!.value as { image: { url: string } }).image.url).toBe("/files/seed/hero.jpg");

    await seed(db, storage, "seed/images");
    const [{ n }] = (await db.select({ n: count() }).from(products)) as [{ n: number }];
    expect(n).toBe(8);
  });

  it("creates then resets the owner", async () => {
    await createOrResetOwner(db, "Owner@Example.com", "Dueña", "contraseña-larga-1");
    await createOrResetOwner(db, "owner@example.com", "Dueña", "contraseña-larga-2");
    const rows = await db.select().from(adminUsers);
    expect(rows).toHaveLength(1);
    expect(rows[0]!.email).toBe("owner@example.com");
    expect(rows[0]!.isOwner).toBe(true);
    expect(rows[0]!.passwordHash).not.toContain("contraseña");
  });
});
