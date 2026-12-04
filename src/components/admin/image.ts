export function fitWithin(
  width: number,
  height: number,
  max: number,
): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.round(width * scale), height: Math.round(height * scale) };
}

/** canvas.toBlob silently returns PNG when it can't encode WebP (older Safari); use JPEG then. */
export function outputType(producedType: string): {
  type: "image/webp" | "image/jpeg";
  ext: "webp" | "jpg";
} {
  return producedType === "image/webp"
    ? { type: "image/webp", ext: "webp" }
    : { type: "image/jpeg", ext: "jpg" };
}

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("encode failed"))), type, quality),
  );

/** Downscales to `max` px on the longest side and re-encodes as WebP (JPEG fallback). */
export async function resizeImage(
  file: File,
  max = 1600,
): Promise<{ blob: Blob; type: "image/webp" | "image/jpeg"; ext: "webp" | "jpg" }> {
  const bitmap = await createImageBitmap(file);
  const { width, height } = fitWithin(bitmap.width, bitmap.height, max);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  let blob = await toBlob(canvas, "image/webp", 0.85);
  const out = outputType(blob.type);
  if (out.type !== blob.type) blob = await toBlob(canvas, "image/jpeg", 0.85);
  return { blob, ...out };
}
