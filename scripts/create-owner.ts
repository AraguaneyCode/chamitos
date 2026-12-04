import { createInterface } from "node:readline/promises";
import { parseArgs } from "node:util";
import { config } from "dotenv";

config({ path: ".env.local" });

const { values } = parseArgs({ options: { email: { type: "string" }, name: { type: "string" } } });
if (!values.email || !values.name) {
  console.error('Usage: npm run create-owner -- --email you@example.com --name "Your name"');
  process.exit(1);
}

const rl = createInterface({ input: process.stdin, output: process.stdout });
const password =
  process.env["OWNER_PASSWORD"] ?? (await rl.question("Password (min 10 characters): "));
rl.close();
if (password.length < 10) {
  console.error("Password must have at least 10 characters.");
  process.exit(1);
}

const { getDb } = await import("../src/server/db/client.server");
const { createOrResetOwner } = await import("../src/server/services/seed.server");
await createOrResetOwner(getDb(), values.email, values.name, password);
console.log(`Owner ${values.email} is ready. Existing sessions were signed out.`);
process.exit(0);
