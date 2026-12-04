import { sql } from "drizzle-orm";
import { migrate } from "drizzle-orm/mysql2/migrator";

import { createDb, type Db } from "../db/client.server";

let shared: Db | undefined;
let migrated = false;

/** Connects to the test database (TEST_DATABASE_URL), migrating once per run. */
export async function createTestDb(): Promise<{ db: Db; reset(): Promise<void> }> {
  const url = process.env["TEST_DATABASE_URL"];
  if (!url) throw new Error("TEST_DATABASE_URL is not set (see .env.example)");
  shared ??= createDb(url);
  const db = shared;
  if (!migrated) {
    await db.execute(sql.raw("SET FOREIGN_KEY_CHECKS = 0"));
    const [rows] = (await db.execute(sql.raw("SHOW TABLES"))) as unknown as [
      Record<string, string>[],
    ];
    for (const row of rows) await db.execute(sql.raw(`DROP TABLE \`${Object.values(row)[0]}\``));
    await db.execute(sql.raw("SET FOREIGN_KEY_CHECKS = 1"));
    await migrate(db, { migrationsFolder: "drizzle" });
    migrated = true;
  }
  return {
    db,
    async reset() {
      const [rows] = (await db.execute(sql.raw("SHOW TABLES"))) as unknown as [
        Record<string, string>[],
      ];
      await db.execute(sql.raw("SET FOREIGN_KEY_CHECKS = 0"));
      for (const row of rows) {
        const name = Object.values(row)[0];
        if (name && name !== "__drizzle_migrations")
          await db.execute(sql.raw(`TRUNCATE TABLE \`${name}\``));
      }
      await db.execute(sql.raw("SET FOREIGN_KEY_CHECKS = 1"));
      // TRUNCATE resets AUTO_INCREMENT; restore the production starting number.
      await db.execute(sql.raw("ALTER TABLE `orders` AUTO_INCREMENT = 1001"));
    },
  };
}
