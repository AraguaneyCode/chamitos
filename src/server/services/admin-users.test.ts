import { beforeEach, describe, expect, it } from "vitest";

import type { Db } from "../db/client.server";
import { adminUsers } from "../db/schema";
import { createTestDb } from "../test/db";
import { getSessionUser, login } from "./auth.server";
import { createAdmin, listAdmins, setAdminActive } from "./admin-users.server";
import { createOrResetOwner } from "./seed.server";

let db: Db;
let ownerId: number;
beforeEach(async () => {
  const t = await createTestDb();
  await t.reset();
  db = t.db;
  await createOrResetOwner(db, "owner@k.test", "Dueña", "contraseña-1234");
  ownerId = (await db.select().from(adminUsers))[0]!.id;
});

describe("admin users", () => {
  it("creates staff, rejects duplicate email", async () => {
    const u = await createAdmin(db, {
      email: "Ana@K.test",
      name: "Ana",
      password: "clave-segura-99",
    });
    expect(u).toMatchObject({ email: "ana@k.test", isOwner: false, active: true });
    await expect(
      createAdmin(db, { email: "ana@k.test", name: "Otra", password: "clave-segura-99" }),
    ).rejects.toThrow("EMAIL_TAKEN");
    expect((await listAdmins(db)).map((a) => a.email)).toEqual(["owner@k.test", "ana@k.test"]);
  });
  it("owner cannot deactivate self", async () => {
    await expect(setAdminActive(db, ownerId, ownerId, false)).rejects.toThrow("SELF");
  });
  it("deactivated admin's sessions revoked", async () => {
    const u = await createAdmin(db, {
      email: "ana@k.test",
      name: "Ana",
      password: "clave-segura-99",
    });
    const r = await login(db, "ana@k.test", "clave-segura-99", "1.1.1.1");
    if (!r.ok) throw new Error(r.code);
    await setAdminActive(db, ownerId, u.id, false);
    expect(await getSessionUser(db, r.token)).toBeNull();
    expect((await login(db, "ana@k.test", "clave-segura-99", "1.1.1.2")).ok).toBe(false);
  });
});
