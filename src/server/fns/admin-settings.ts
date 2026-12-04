import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { adminInputSchema, settingsInputSchema } from "@/shared/product";
import { getDb } from "../db/client.server";
import {
  getSettings,
  listSubscribers,
  saveSettings,
  subscribersCsv,
} from "../services/admin-settings.server";
import { createAdmin, listAdmins, setAdminActive } from "../services/admin-users.server";
import { adminMiddleware, ownerMiddleware } from "./admin-middleware";

export const getSettingsFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(() => getSettings(getDb()));

export const saveSettingsFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(settingsInputSchema)
  .handler(({ data }) => saveSettings(getDb(), data));

export const listSubscribersFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async () =>
    (await listSubscribers(getDb())).map((s) => ({
      id: s.id,
      email: s.email,
      createdAt: s.createdAt.toISOString(),
    })),
  );

export const subscribersCsvFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(() => subscribersCsv(getDb()));

export const listAdminsFn = createServerFn({ method: "GET" })
  .middleware([ownerMiddleware])
  .handler(() => listAdmins(getDb()));

export const createAdminFn = createServerFn({ method: "POST" })
  .middleware([ownerMiddleware])
  .inputValidator(adminInputSchema)
  .handler(async ({ data }) => {
    try {
      return { ok: true as const, admin: await createAdmin(getDb(), data) };
    } catch (e) {
      if (e instanceof Error && e.message === "EMAIL_TAKEN")
        return { ok: false as const, code: "EMAIL_TAKEN" as const };
      throw e;
    }
  });

export const setAdminActiveFn = createServerFn({ method: "POST" })
  .middleware([ownerMiddleware])
  .inputValidator(z.object({ id: z.number().int().positive(), active: z.boolean() }))
  .handler(async ({ data, context }) => {
    await setAdminActive(getDb(), context.admin.id, data.id, data.active);
    return { ok: true };
  });
