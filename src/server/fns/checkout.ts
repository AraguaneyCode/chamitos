import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import type { CheckoutInput } from "@/shared/checkout";
import { getDb } from "../db/client.server";
import { clientIp } from "../request.server";
import { createOrder } from "../services/orders.server";
import { subscribeEmail } from "../services/subscribers.server";

// createOrder validates with checkoutSchema itself so the client gets its error codes
// (INVALID with the missing fields) instead of a generic validation exception.
export const submitOrder = createServerFn({ method: "POST" })
  .inputValidator(
    (data: unknown) => (typeof data === "object" && data !== null ? data : {}) as CheckoutInput,
  )
  .handler(({ data }) => createOrder(getDb(), data, clientIp()));

export const subscribe = createServerFn({ method: "POST" })
  .inputValidator(z.object({ email: z.string().trim().toLowerCase().email().max(255) }))
  .handler(({ data }) => subscribeEmail(getDb(), data.email, clientIp()));
