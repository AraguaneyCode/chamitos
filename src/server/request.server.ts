import { getRequestHeader } from "@tanstack/react-start/server";

/** Client IP behind Vercel's proxy (x-real-ip, then first x-forwarded-for hop). */
export function clientIp(): string {
  const real = getRequestHeader("x-real-ip");
  if (real) return real.trim();
  const fwd = getRequestHeader("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || "0.0.0.0";
}
