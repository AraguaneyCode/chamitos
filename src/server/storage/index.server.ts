import path from "node:path";

import { env } from "../env.server";
import { createLocalStorage } from "./local.server";
import { createSpacesStorage } from "./spaces.server";
import type { StorageDriver } from "./types";

export const LOCAL_UPLOAD_DIR = path.resolve(".uploads");

let driver: StorageDriver | undefined;

export function getStorage(): StorageDriver {
  if (driver) return driver;
  const e = env();
  if (e.STORAGE_DRIVER === "local") {
    if (process.env["VERCEL"])
      throw new Error("STORAGE_DRIVER=local cannot run on Vercel (read-only filesystem)");
    driver = createLocalStorage(LOCAL_UPLOAD_DIR, e.SESSION_SECRET);
  } else {
    driver = createSpacesStorage({
      endpoint: e.SPACES_ENDPOINT,
      region: e.SPACES_REGION,
      bucket: e.SPACES_BUCKET,
      key: e.SPACES_KEY,
      secret: e.SPACES_SECRET,
      cdnUrl: e.SPACES_CDN_URL,
    });
  }
  return driver;
}
