export type UploadFolder = "products" | "categories" | "content" | "instagram";
export type UploadExt = "webp" | "jpg" | "png";

export const ALLOWED_UPLOAD_TYPES = {
  "image/webp": "webp",
  "image/jpeg": "jpg",
  "image/png": "png",
} as const satisfies Record<string, UploadExt>;
export type UploadContentType = keyof typeof ALLOWED_UPLOAD_TYPES;
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;

export interface StorageDriver {
  presignPut(key: string, contentType: string): Promise<{ uploadUrl: string; publicUrl: string }>;
  /** Server-side write (seed script). Returns the public URL. */
  put(key: string, body: Uint8Array, contentType: string): Promise<string>;
  delete(key: string): Promise<void>;
}

const KEY_RE = /^(products|categories|content|instagram|seed)\/[A-Za-z0-9/_-]+\.(webp|jpg|png)$/;

/** Rejects path traversal and anything outside the known folders. */
export function assertValidKey(key: string): void {
  if (key.includes("..") || key.startsWith("/") || !KEY_RE.test(key)) {
    throw new Error(`Invalid storage key: ${key}`);
  }
}

export function makeUploadKey(folder: UploadFolder, ext: UploadExt): string {
  const year = new Date().getUTCFullYear();
  const rand = crypto.randomUUID().replaceAll("-", "");
  return `${folder}/${year}/${rand}.${ext}`;
}
