import { eq } from "drizzle-orm";

import type { PublicSettings } from "@/shared/types";
import type { Db } from "../db/client.server";
import { settings } from "../db/schema";

export async function getSettingsRow(db: Db) {
  const [row] = await db.select().from(settings).where(eq(settings.id, 1));
  if (!row) throw new Error("Store settings missing — run `npm run db:seed`");
  return row;
}

export async function getPublicSettings(db: Db): Promise<PublicSettings> {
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
  };
}
