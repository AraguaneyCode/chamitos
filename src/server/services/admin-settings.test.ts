import { beforeEach, describe, expect, it } from "vitest";

import type { Db } from "../db/client.server";
import { subscribers } from "../db/schema";
import { seededDb } from "../test/store";
import { getSettings, saveSettings, subscribersCsv } from "./admin-settings.server";
import { getPublicSettings } from "./settings.server";

let db: Db;
beforeEach(async () => {
  db = await seededDb();
});

describe("settings", () => {
  it('rejects whatsapp "04141234567" (must be normalized first)', async () => {
    await expect(
      saveSettings(db, { ...(await getSettings(db)), whatsappNumber: "04141234567" }),
    ).rejects.toThrow();
  });
  it('accepts "584141234567" and empty', async () => {
    await saveSettings(db, { ...(await getSettings(db)), whatsappNumber: "584241112233" });
    expect((await getPublicSettings(db)).whatsappNumber).toBe("584241112233");
    await saveSettings(db, { ...(await getSettings(db)), whatsappNumber: "" });
    expect((await getPublicSettings(db)).whatsappNumber).toBe("");
  });
  it("validates social URLs", async () => {
    await expect(
      saveSettings(db, { ...(await getSettings(db)), instagramUrl: "instagram.com/x" }),
    ).rejects.toThrow();
    await saveSettings(db, {
      ...(await getSettings(db)),
      instagramUrl: "https://instagram.com/kidloo",
      storeName: "Kidloo VE",
    });
    expect((await getPublicSettings(db)).storeName).toBe("Kidloo VE");
  });
});

describe("subscribers", () => {
  it("CSV has header and escapes commas and quotes", async () => {
    await db.insert(subscribers).values([{ email: "a@b.com" }, { email: 'we,"ird"@x.com' }]);
    const csv = await subscribersCsv(db);
    const lines = csv.trim().split("\n");
    expect(lines[0]).toBe("email,fecha");
    expect(lines).toHaveLength(3);
    expect(csv).toContain('"we,""ird""@x.com"');
  });
});
