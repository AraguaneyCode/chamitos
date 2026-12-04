import { config } from "dotenv";

config({ path: ".env.local" });

const { getDb } = await import("../src/server/db/client.server");
const { getStorage } = await import("../src/server/storage/index.server");
const { seed } = await import("../src/server/services/seed.server");

await seed(getDb(), getStorage(), "seed/images");
console.log("Seed complete (skipped if the store already had data).");
process.exit(0);
