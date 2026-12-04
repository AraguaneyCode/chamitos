import { drizzle, type MySql2Database } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";

import { env } from "../env.server";
import * as schema from "./schema";

export type Db = MySql2Database<typeof schema>;

export function createDb(url: string, caCert = ""): Db {
  const host = new URL(url).hostname;
  const isLocal = host === "localhost" || host === "127.0.0.1";
  const pool = mysql.createPool({
    uri: url,
    connectionLimit: 5,
    timezone: "Z",
    ...(caCert ? { ssl: { ca: caCert, rejectUnauthorized: true } } : {}),
    // Local Docker MySQL only: no TLS, so let mysql2 fetch the server key.
    ...(isLocal && !caCert ? { allowPublicKeyRetrieval: true } : {}),
  });
  return drizzle(pool, { schema, mode: "default" });
}

let db: Db | undefined;

/** Process-wide pool (one per serverless instance). */
export function getDb(): Db {
  db ??= createDb(env().DATABASE_URL, env().DATABASE_CA_CERT);
  return db;
}
