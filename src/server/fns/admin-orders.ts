import { createServerFn } from "@tanstack/react-start";

import { getDb } from "../db/client.server";
import { countNewOrders } from "../services/admin-orders.server";
import { adminMiddleware } from "./admin-middleware";

export const countNewOrdersFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(() => countNewOrders(getDb()));
