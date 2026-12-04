import { createHash, randomBytes } from "node:crypto";
import bcrypt from "bcryptjs";
import { and, eq, gt, ne } from "drizzle-orm";

import type { AdminUser } from "@/shared/types";
import type { Db } from "../db/client.server";
import { adminSessions, adminUsers } from "../db/schema";
import { hitRateLimit } from "./rate-limit.server";
import { hashPassword } from "./seed.server";

export const SESSION_COOKIE = "kidloo_admin";
export const SESSION_DAYS = 30;
const DAY = 86400_000;
const LOGIN_LIMIT = { limit: 10, windowSec: 15 * 60 };
// Compared against when the email is unknown, so timing doesn't reveal which emails exist.
const DUMMY_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO5h0o4H0rGLa6xHtq8hHjJ5xDJHnqKbe";

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");
const toAdmin = (u: typeof adminUsers.$inferSelect): AdminUser => ({
  id: u.id,
  email: u.email,
  name: u.name,
  isOwner: u.isOwner,
});

export async function login(
  db: Db,
  email: string,
  password: string,
  ip: string,
): Promise<{ ok: true; token: string } | { ok: false; code: "INVALID" | "RATE_LIMITED" }> {
  const normalized = email.trim().toLowerCase();
  const ipOk = await hitRateLimit(db, `login:ip:${ip}`, LOGIN_LIMIT.limit, LOGIN_LIMIT.windowSec);
  const emailOk = await hitRateLimit(
    db,
    `login:email:${normalized}`,
    LOGIN_LIMIT.limit,
    LOGIN_LIMIT.windowSec,
  );
  if (!ipOk || !emailOk) return { ok: false, code: "RATE_LIMITED" };

  const [user] = await db.select().from(adminUsers).where(eq(adminUsers.email, normalized));
  const valid = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !user.active || !valid) return { ok: false, code: "INVALID" };

  const token = randomBytes(32).toString("hex");
  await db.insert(adminSessions).values({
    tokenHash: hashToken(token),
    adminUserId: user.id,
    expiresAt: new Date(Date.now() + SESSION_DAYS * DAY),
  });
  await db.update(adminUsers).set({ lastLoginAt: new Date() }).where(eq(adminUsers.id, user.id));
  return { ok: true, token };
}

/** Resolves a session token to its active admin, sliding the 30-day expiry forward. */
export async function getSessionUser(db: Db, token: string): Promise<AdminUser | null> {
  if (!/^[0-9a-f]{64}$/.test(token)) return null;
  const [row] = await db
    .select({ session: adminSessions, user: adminUsers })
    .from(adminSessions)
    .innerJoin(adminUsers, eq(adminUsers.id, adminSessions.adminUserId))
    .where(
      and(eq(adminSessions.tokenHash, hashToken(token)), gt(adminSessions.expiresAt, new Date())),
    );
  if (!row || !row.user.active) return null;
  if (row.session.expiresAt.getTime() < Date.now() + (SESSION_DAYS - 1) * DAY) {
    await db
      .update(adminSessions)
      .set({ expiresAt: new Date(Date.now() + SESSION_DAYS * DAY) })
      .where(eq(adminSessions.id, row.session.id));
  }
  return toAdmin(row.user);
}

export async function logout(db: Db, token: string): Promise<void> {
  await db.delete(adminSessions).where(eq(adminSessions.tokenHash, hashToken(token)));
}

export async function changePassword(
  db: Db,
  userId: number,
  current: string,
  next: string,
  /** The session making the change stays signed in; every other session is revoked. */
  keepToken?: string,
): Promise<boolean> {
  if (next.length < 10) return false;
  const [user] = await db.select().from(adminUsers).where(eq(adminUsers.id, userId));
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) return false;
  await db
    .update(adminUsers)
    .set({ passwordHash: await hashPassword(next) })
    .where(eq(adminUsers.id, userId));
  await db
    .delete(adminSessions)
    .where(
      and(
        eq(adminSessions.adminUserId, userId),
        keepToken ? ne(adminSessions.tokenHash, hashToken(keepToken)) : undefined,
      ),
    );
  return true;
}
