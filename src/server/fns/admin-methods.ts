import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { deliveryMethodInputSchema, paymentMethodInputSchema } from "@/shared/product";
import { getDb } from "../db/client.server";
import * as m from "../services/admin-methods.server";
import { adminMiddleware } from "./admin-middleware";

const ids = z.object({ ids: z.array(z.number().int().positive()).max(100) });
const id = z.object({ id: z.number().int().positive() });

const toJson = <T extends { createdAt: Date; updatedAt: Date }>(r: T) => ({
  ...r,
  createdAt: r.createdAt.toISOString(),
  updatedAt: r.updatedAt.toISOString(),
});

export const listDeliveryFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async () => (await m.listDeliveryMethods(getDb())).map(toJson));
export const saveDeliveryFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(deliveryMethodInputSchema)
  .handler(async ({ data }) => toJson(await m.saveDeliveryMethod(getDb(), data)));
export const deleteDeliveryFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(id)
  .handler(({ data }) => m.deleteDeliveryMethod(getDb(), data.id));
export const reorderDeliveryFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(ids)
  .handler(async ({ data }) => {
    await m.reorderDeliveryMethods(getDb(), data.ids);
    return { ok: true };
  });

export const listPaymentFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(async () => (await m.listPaymentMethods(getDb())).map(toJson));
export const savePaymentFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(paymentMethodInputSchema)
  .handler(async ({ data }) => toJson(await m.savePaymentMethod(getDb(), data)));
export const deletePaymentFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(id)
  .handler(({ data }) => m.deletePaymentMethod(getDb(), data.id));
export const reorderPaymentFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(ids)
  .handler(async ({ data }) => {
    await m.reorderPaymentMethods(getDb(), data.ids);
    return { ok: true };
  });
