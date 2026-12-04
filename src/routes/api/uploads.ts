import { createFileRoute } from "@tanstack/react-router";

// Receives presigned uploads for the local storage driver (development only).
export const Route = createFileRoute("/api/uploads")({
  server: {
    handlers: {
      PUT: async ({ request }) => {
        const { env } = await import("@/server/env.server");
        const e = env();
        if (e.STORAGE_DRIVER !== "local") return new Response("Not found", { status: 404 });
        const { verifyLocalUpload } = await import("@/server/storage/local.server");
        const { ALLOWED_UPLOAD_TYPES, MAX_UPLOAD_BYTES } = await import("@/server/storage/types");
        const { getStorage } = await import("@/server/storage/index.server");
        const url = new URL(request.url);
        const key = url.searchParams.get("key") ?? "";
        const contentType = request.headers.get("content-type") ?? "";
        const ok = verifyLocalUpload(
          e.SESSION_SECRET,
          key,
          url.searchParams.get("exp") ?? "",
          url.searchParams.get("sig") ?? "",
          contentType,
        );
        if (!ok) return new Response("Forbidden", { status: 403 });
        if (!(contentType in ALLOWED_UPLOAD_TYPES))
          return new Response("Unsupported type", { status: 415 });
        const body = new Uint8Array(await request.arrayBuffer());
        if (body.byteLength > MAX_UPLOAD_BYTES) return new Response("Too large", { status: 413 });
        await getStorage().put(key, body, contentType);
        return new Response(null, { status: 204 });
      },
    },
  },
});
