import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { getStorage } from "../storage/index.server";
import { ALLOWED_UPLOAD_TYPES, makeUploadKey, MAX_UPLOAD_BYTES } from "../storage/types";
import { adminMiddleware } from "./admin-middleware";

export const presignUpload = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(
    z.object({
      folder: z.enum(["products", "categories", "content", "instagram"]),
      contentType: z.enum(Object.keys(ALLOWED_UPLOAD_TYPES) as [keyof typeof ALLOWED_UPLOAD_TYPES]),
      size: z.number().int().positive().max(MAX_UPLOAD_BYTES, "La imagen supera 5 MB"),
    }),
  )
  .handler(async ({ data }) => {
    const key = makeUploadKey(data.folder, ALLOWED_UPLOAD_TYPES[data.contentType]);
    const { uploadUrl, publicUrl } = await getStorage().presignPut(key, data.contentType);
    return { key, uploadUrl, publicUrl };
  });

/** Best-effort removal of objects no longer referenced. */
export const deleteUploads = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ keys: z.array(z.string().max(300)).max(50) }))
  .handler(async ({ data }) => {
    await Promise.allSettled(data.keys.map((k) => getStorage().delete(k)));
    return { ok: true };
  });
