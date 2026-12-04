import { createHmac, timingSafeEqual } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";

import { assertValidKey, type StorageDriver } from "./types";

const EXPIRY_SECONDS = 600;

function sign(secret: string, key: string, exp: string, contentType: string): string {
  return createHmac("sha256", secret).update(`${key}|${exp}|${contentType}`).digest("hex");
}

export function verifyLocalUpload(
  secret: string,
  key: string,
  exp: string,
  sig: string,
  contentType: string,
): boolean {
  try {
    assertValidKey(key);
  } catch {
    return false;
  }
  if (!/^\d+$/.test(exp) || Number(exp) < Math.floor(Date.now() / 1000)) return false;
  const expected = Buffer.from(sign(secret, key, exp, contentType));
  const given = Buffer.from(sig);
  return expected.length === given.length && timingSafeEqual(expected, given);
}

/** Development driver: files under `root`, served by the app at /files/*. */
export function createLocalStorage(
  root: string,
  secret: string,
): StorageDriver & { filePath(key: string): string } {
  const filePath = (key: string) => {
    assertValidKey(key);
    return path.join(root, key);
  };
  return {
    filePath,
    async presignPut(key, contentType) {
      assertValidKey(key);
      const exp = String(Math.floor(Date.now() / 1000) + EXPIRY_SECONDS);
      const sig = sign(secret, key, exp, contentType);
      return {
        uploadUrl: `/api/uploads?key=${encodeURIComponent(key)}&exp=${exp}&sig=${sig}`,
        publicUrl: `/files/${key}`,
      };
    },
    async put(key, body) {
      const file = filePath(key);
      await mkdir(path.dirname(file), { recursive: true });
      await writeFile(file, body);
      return `/files/${key}`;
    },
    async delete(key) {
      await rm(filePath(key), { force: true });
    },
  };
}
