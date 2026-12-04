import { createServerFn } from "@tanstack/react-start";
import { deleteCookie, getCookie, setCookie } from "@tanstack/react-start/server";
import { z } from "zod";

import { getDb } from "../db/client.server";
import { clientIp } from "../request.server";
import {
  changePassword,
  getSessionUser,
  login,
  logout,
  SESSION_COOKIE,
  SESSION_DAYS,
} from "../services/auth.server";
import { adminMiddleware } from "./admin-middleware";

const cookieOptions = () => ({
  httpOnly: true,
  secure: process.env["NODE_ENV"] === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: SESSION_DAYS * 86400,
});

export const loginFn = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email: z.string().max(255), password: z.string().max(200) }))
  .handler(async ({ data }) => {
    const r = await login(getDb(), data.email, data.password, clientIp());
    if (!r.ok) return r;
    setCookie(SESSION_COOKIE, r.token, cookieOptions());
    return { ok: true as const };
  });

export const logoutFn = createServerFn({ method: "POST" }).handler(async () => {
  const token = getCookie(SESSION_COOKIE);
  if (token) await logout(getDb(), token);
  deleteCookie(SESSION_COOKIE, { path: "/" });
  return { ok: true };
});

/** Current admin or null; refreshes the cookie so the 30-day window slides. */
export const getAdminFn = createServerFn({ method: "GET" }).handler(async () => {
  const token = getCookie(SESSION_COOKIE);
  if (!token) return null;
  const admin = await getSessionUser(getDb(), token);
  if (admin) setCookie(SESSION_COOKIE, token, cookieOptions());
  return admin;
});

export const changePasswordFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ current: z.string().max(200), next: z.string().min(10).max(200) }))
  .handler(async ({ data, context }) => ({
    ok: await changePassword(
      getDb(),
      context.admin.id,
      data.current,
      data.next,
      getCookie(SESSION_COOKIE),
    ),
  }));
