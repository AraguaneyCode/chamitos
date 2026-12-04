import { z } from "zod";

const schema = z.object({
  DATABASE_URL: z.string().min(1),
  DATABASE_CA_CERT: z.string().optional().default(""),
  SESSION_SECRET: z.string().min(16),
  STORAGE_DRIVER: z.enum(["local", "spaces"]).default("local"),
  PUBLIC_SITE_URL: z.string().default("http://localhost:3000"),
  SPACES_ENDPOINT: z.string().optional().default(""),
  SPACES_REGION: z.string().optional().default(""),
  SPACES_BUCKET: z.string().optional().default(""),
  SPACES_KEY: z.string().optional().default(""),
  SPACES_SECRET: z.string().optional().default(""),
  SPACES_CDN_URL: z.string().optional().default(""),
});

export type Env = z.infer<typeof schema>;

let cached: Env | undefined;

/** Parsed environment. Lazy so importing server modules never throws at build time. */
export function env(): Env {
  cached ??= schema.parse(process.env);
  return cached;
}

/** Test hook: forget the parsed env after tests mutate process.env. */
export function resetEnvCache() {
  cached = undefined;
}
