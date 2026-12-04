import { beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "../db/client.server";
import { createTestDb } from "../test/db";
import { hitRateLimit } from "./rate-limit.server";

let db: Db;
beforeAll(async () => {
  const t = await createTestDb();
  await t.reset();
  db = t.db;
});

describe("hitRateLimit", () => {
  it("allows up to the limit, then blocks", async () => {
    for (let i = 0; i < 3; i++) expect(await hitRateLimit(db, "k1", 3, 60)).toBe(true);
    expect(await hitRateLimit(db, "k1", 3, 60)).toBe(false);
    expect(await hitRateLimit(db, "other", 3, 60)).toBe(true);
  });

  it("window rollover allows again", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-04T10:00:00Z"));
    for (let i = 0; i < 2; i++) await hitRateLimit(db, "k2", 2, 60);
    expect(await hitRateLimit(db, "k2", 2, 60)).toBe(false);
    vi.setSystemTime(new Date("2026-12-04T10:01:01Z"));
    expect(await hitRateLimit(db, "k2", 2, 60)).toBe(true);
    vi.useRealTimers();
  });
});
