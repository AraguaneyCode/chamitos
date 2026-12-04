import { asc, eq } from "drizzle-orm";

import { adminInputSchema, type AdminInput } from "@/shared/product";
import type { Db } from "../db/client.server";
import { adminSessions, adminUsers } from "../db/schema";
import { hashPassword } from "./seed.server";

export type AdminRow = {
  id: number;
  email: string;
  name: string;
  isOwner: boolean;
  active: boolean;
  lastLoginAt: string | null;
};

export async function listAdmins(db: Db): Promise<AdminRow[]> {
  const rows = await db.select().from(adminUsers).orderBy(asc(adminUsers.id));
  return rows.map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    isOwner: u.isOwner,
    active: u.active,
    lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
  }));
}

export async function createAdmin(db: Db, raw: AdminInput): Promise<AdminRow> {
  const input = adminInputSchema.parse(raw);
  const [existing] = await db
    .select({ id: adminUsers.id })
    .from(adminUsers)
    .where(eq(adminUsers.email, input.email));
  if (existing) throw new Error("EMAIL_TAKEN");
  await db.insert(adminUsers).values({
    email: input.email,
    name: input.name,
    passwordHash: await hashPassword(input.password),
  });
  return (await listAdmins(db)).find((a) => a.email === input.email)!;
}

/** Deactivating signs the user out everywhere. Nobody can deactivate themselves. */
export async function setAdminActive(
  db: Db,
  actorId: number,
  id: number,
  active: boolean,
): Promise<void> {
  if (actorId === id && !active) throw new Error("SELF");
  await db.update(adminUsers).set({ active }).where(eq(adminUsers.id, id));
  if (!active) await db.delete(adminSessions).where(eq(adminSessions.adminUserId, id));
}
