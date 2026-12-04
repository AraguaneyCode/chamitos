import { createMiddleware } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";

import { getDb } from "../db/client.server";
import { getSessionUser, SESSION_COOKIE } from "../services/auth.server";

/** Message the client watches for to send the admin back to the login screen. */
export const UNAUTHORIZED = "UNAUTHORIZED";
export const FORBIDDEN = "FORBIDDEN";

export const adminMiddleware = createMiddleware({ type: "function" }).server(async ({ next }) => {
  const token = getCookie(SESSION_COOKIE);
  const admin = token ? await getSessionUser(getDb(), token) : null;
  if (!admin) throw new Error(UNAUTHORIZED);
  return next({ context: { admin } });
});

export const ownerMiddleware = createMiddleware({ type: "function" })
  .middleware([adminMiddleware])
  .server(async ({ next, context }) => {
    if (!context.admin.isOwner) throw new Error(FORBIDDEN);
    return next();
  });
