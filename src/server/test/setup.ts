import { config } from "dotenv";

config({ path: ".env.local" });
process.env["SESSION_SECRET"] ??= "test-session-secret-0123456789";
