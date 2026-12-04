import { mkdtemp, readFile, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createLocalStorage, verifyLocalUpload } from "./local.server";

const SECRET = "test-session-secret-0123456789";
let dir: string;

beforeEach(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "kidloo-up-"));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

function parse(uploadUrl: string) {
  const u = new URL(uploadUrl, "http://x");
  return {
    key: u.searchParams.get("key")!,
    exp: u.searchParams.get("exp")!,
    sig: u.searchParams.get("sig")!,
  };
}

describe("local storage", () => {
  it("presign then verify accepts matching signature", async () => {
    const s = createLocalStorage(dir, SECRET);
    const { uploadUrl, publicUrl } = await s.presignPut("products/2026/abc.webp", "image/webp");
    expect(publicUrl).toBe("/files/products/2026/abc.webp");
    const { key, exp, sig } = parse(uploadUrl);
    expect(verifyLocalUpload(SECRET, key, exp, sig, "image/webp")).toBe(true);
  });

  it("rejects expired or tampered signature", async () => {
    const s = createLocalStorage(dir, SECRET);
    const { uploadUrl } = await s.presignPut("products/2026/abc.webp", "image/webp");
    const { key, exp, sig } = parse(uploadUrl);
    expect(verifyLocalUpload(SECRET, key, exp, sig, "image/png")).toBe(false);
    expect(verifyLocalUpload(SECRET, "products/2026/other.webp", exp, sig, "image/webp")).toBe(
      false,
    );
    const past = String(Math.floor(Date.now() / 1000) - 1);
    expect(verifyLocalUpload(SECRET, key, past, sig, "image/webp")).toBe(false);
  });

  it('rejects key with ".."', async () => {
    const s = createLocalStorage(dir, SECRET);
    await expect(s.presignPut("../etc/passwd", "image/webp")).rejects.toThrow();
    await expect(
      s.put("products/../../x.webp", new Uint8Array([1]), "image/webp"),
    ).rejects.toThrow();
  });

  it("put writes file and delete removes it", async () => {
    const s = createLocalStorage(dir, SECRET);
    const url = await s.put("content/2026/a.jpg", new Uint8Array([1, 2, 3]), "image/jpeg");
    expect(url).toBe("/files/content/2026/a.jpg");
    expect([...(await readFile(path.join(dir, "content/2026/a.jpg")))]).toEqual([1, 2, 3]);
    await s.delete("content/2026/a.jpg");
    await expect(stat(path.join(dir, "content/2026/a.jpg"))).rejects.toThrow();
  });
});
