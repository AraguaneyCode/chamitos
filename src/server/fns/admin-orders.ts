import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { ORDER_STATUSES } from "@/shared/types";
import { getDb } from "../db/client.server";
import {
  countNewOrders,
  getOrder,
  listOrders,
  setStatus,
  updateOrder,
} from "../services/admin-orders.server";
import { adminMiddleware } from "./admin-middleware";

export const countNewOrdersFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(() => countNewOrders(getDb()));

export const orderFiltersSchema = z.object({
  q: z.string().max(100).optional(),
  status: z.enum(ORDER_STATUSES).optional(),
  page: z.number().int().min(1).optional(),
});

export const listOrdersFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .inputValidator(orderFiltersSchema)
  .handler(({ data }) => listOrders(getDb(), data));

export const getOrderFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ number: z.number().int().positive() }))
  .handler(({ data }) => getOrder(getDb(), data.number));

export const setStatusFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ number: z.number().int().positive(), status: z.enum(ORDER_STATUSES) }))
  .handler(async ({ data, context }) => {
    await setStatus(getDb(), data.number, data.status, context.admin.id);
    return getOrder(getDb(), data.number);
  });

export const updateOrderFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(
    z.object({
      number: z.number().int().positive(),
      shippingCents: z.number().int().min(0).nullable().optional(),
      items: z
        .array(z.object({ id: z.number().int(), qty: z.number().int().min(1).max(99) }))
        .optional(),
      removeItemIds: z.array(z.number().int()).optional(),
      internalNote: z.string().max(2000).optional(),
    }),
  )
  .handler(({ data, context }) => {
    const { number, ...patch } = data;
    return updateOrder(getDb(), number, patch, context.admin.id);
  });
