import { desc, eq } from "drizzle-orm";

import { settingsInputSchema, type SettingsInput } from "@/shared/product";
import type { Db } from "../db/client.server";
import { settings, subscribers } from "../db/schema";
import { getSettingsRow } from "./settings.server";

export async function getSettings(db: Db): Promise<SettingsInput> {
  const s = await getSettingsRow(db);
  return {
    storeName: s.storeName,
    logoUrl: s.logoUrl,
    whatsappNumber: s.whatsappNumber,
    contactPhone: s.contactPhone,
    contactEmail: s.contactEmail,
    address: s.address,
    instagramUrl: s.instagramUrl,
    instagramHandle: s.instagramHandle,
    facebookUrl: s.facebookUrl,
    tiktokUrl: s.tiktokUrl,
    orderMessageIntro: s.orderMessageIntro,
  };
}

export async function saveSettings(db: Db, raw: SettingsInput): Promise<SettingsInput> {
  const input = settingsInputSchema.parse(raw);
  await db.update(settings).set(input).where(eq(settings.id, 1));
  return getSettings(db);
}

export const listSubscribers = (db: Db) =>
  db.select().from(subscribers).orderBy(desc(subscribers.createdAt), desc(subscribers.id));

const csvCell = (v: string) => (/[",\n]/.test(v) ? `"${v.replaceAll('"', '""')}"` : v);

export async function subscribersCsv(db: Db): Promise<string> {
  const rows = await listSubscribers(db);
  return (
    [
      "email,fecha",
      ...rows.map((r) => `${csvCell(r.email)},${r.createdAt.toISOString().slice(0, 10)}`),
    ].join("\n") + "\n"
  );
}
