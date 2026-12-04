import { config } from "dotenv";
import { migrate } from "drizzle-orm/mysql2/migrator";

import { createDb } from "../src/server/db/client.server";

config({ path: ".env.local" });

const url = process.env["DATABASE_URL"];
if (!url) throw new Error("DATABASE_URL is not set");
const db = createDb(url, process.env["DATABASE_CA_CERT"] ?? "");
await migrate(db, { migrationsFolder: "drizzle" });
console.log("Migrations applied");
process.exit(0);
