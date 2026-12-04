import { createServerFn } from "@tanstack/react-start";

import { getDb } from "../db/client.server";
import { getDashboard } from "../services/admin-stats.server";
import { adminMiddleware } from "./admin-middleware";

export const getDashboardFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(() => getDashboard(getDb(), new Date()));
