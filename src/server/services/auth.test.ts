import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import type { Db } from "../db/client.server";
import { adminSessions, adminUsers } from "../db/schema";
import { createTestDb } from "../test/db";
import { changePassword, getSessionUser, login, logout } from "./auth.server";
import { createOrResetOwner } from "./seed.server";

let db: Db;
const PW = "una-clave-segura-1";

beforeEach(async () => {
  const t = await createTestDb();
  await t.reset();
  db = t.db;
  await createOrResetOwner(db, "owner@kidloo.test", "Dueña", PW);
});

describe("auth", () => {
  it("logs in with right password (case-insensitive email) and resolves the session", async () => {
    const r = await login(db, " Owner@Kidloo.test ", PW, "1.1.1.1");
    if (!r.ok) throw new Error(r.code);
    expect(await getSessionUser(db, r.token)).toMatchObject({
      email: "owner@kidloo.test",
      name: "Dueña",
      isOwner: true,
    });
  });

  it("wrong password → INVALID", async () => {
    expect(await login(db, "owner@kidloo.test", "nope-nope-nope", "1.1.1.1")).toEqual({
      ok: false,
      code: "INVALID",
    });
    expect(await login(db, "nobody@kidloo.test", PW, "1.1.1.1")).toEqual({
      ok: false,
      code: "INVALID",
    });
  });

  it("inactive user → INVALID", async () => {
    await db.update(adminUsers).set({ active: false });
    expect(await login(db, "owner@kidloo.test", PW, "1.1.1.1")).toEqual({
      ok: false,
      code: "INVALID",
    });
  });

  it("11th attempt in 15 min → RATE_LIMITED, even with the right password", async () => {
    for (let i = 0; i < 10; i++) await login(db, "owner@kidloo.test", "wrong-wrong", "2.2.2.2");
    expect(await login(db, "owner@kidloo.test", PW, "2.2.2.2")).toEqual({
      ok: false,
      code: "RATE_LIMITED",
    });
  });

  it("per-email limit applies across IPs", async () => {
    for (let i = 0; i < 10; i++) await login(db, "owner@kidloo.test", "wrong-wrong", `3.3.3.${i}`);
    expect(await login(db, "owner@kidloo.test", PW, "4.4.4.4")).toEqual({
      ok: false,
      code: "RATE_LIMITED",
    });
  });

  it("session token stored hashed", async () => {
    const r = await login(db, "owner@kidloo.test", PW, "1.1.1.1");
    if (!r.ok) throw new Error(r.code);
    const [row] = await db.select().from(adminSessions);
    expect(row!.tokenHash).not.toBe(r.token);
    expect(row!.tokenHash).toBe(createHash("sha256").update(r.token).digest("hex"));
  });

  it("expired session → null; garbage token → null", async () => {
    const r = await login(db, "owner@kidloo.test", PW, "1.1.1.1");
    if (!r.ok) throw new Error(r.code);
    await db.update(adminSessions).set({ expiresAt: new Date(Date.now() - 1000) });
    expect(await getSessionUser(db, r.token)).toBeNull();
    expect(await getSessionUser(db, "x")).toBeNull();
  });

  it("session of a deactivated admin → null", async () => {
    const r = await login(db, "owner@kidloo.test", PW, "1.1.1.1");
    if (!r.ok) throw new Error(r.code);
    await db.update(adminUsers).set({ active: false });
    expect(await getSessionUser(db, r.token)).toBeNull();
  });

  it("slides expiry forward when used", async () => {
    const r = await login(db, "owner@kidloo.test", PW, "1.1.1.1");
    if (!r.ok) throw new Error(r.code);
    const soon = new Date(Date.now() + 2 * 86400_000);
    await db.update(adminSessions).set({ expiresAt: soon });
    await getSessionUser(db, r.token);
    const [row] = await db.select().from(adminSessions);
    expect(row!.expiresAt.getTime()).toBeGreaterThan(Date.now() + 29 * 86400_000);
  });

  it("logout revokes", async () => {
    const r = await login(db, "owner@kidloo.test", PW, "1.1.1.1");
    if (!r.ok) throw new Error(r.code);
    await logout(db, r.token);
    expect(await getSessionUser(db, r.token)).toBeNull();
  });

  it("changing the password signs out every other session but keeps the current one", async () => {
    const a = await login(db, "owner@kidloo.test", PW, "1.1.1.1");
    const b = await login(db, "owner@kidloo.test", PW, "1.1.1.2");
    if (!a.ok || !b.ok) throw new Error("login");
    const [u] = await db.select().from(adminUsers).where(eq(adminUsers.email, "owner@kidloo.test"));
    expect(await changePassword(db, u!.id, PW, "nueva-clave-123", a.token)).toBe(true);
    expect(await getSessionUser(db, a.token)).not.toBeNull();
    expect(await getSessionUser(db, b.token)).toBeNull();
  });

  it("changePassword requires the current one and a 10+ char new one", async () => {
    const [u] = await db.select().from(adminUsers).where(eq(adminUsers.email, "owner@kidloo.test"));
    expect(await changePassword(db, u!.id, "wrong", "nueva-clave-123")).toBe(false);
    expect(await changePassword(db, u!.id, PW, "corta")).toBe(false);
    expect(await changePassword(db, u!.id, PW, "nueva-clave-123")).toBe(true);
    expect((await login(db, "owner@kidloo.test", "nueva-clave-123", "5.5.5.5")).ok).toBe(true);
  });
});
