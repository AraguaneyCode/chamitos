import { createFileRoute } from "@tanstack/react-router";

const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" };

// Serves uploads stored by the local storage driver from a built Node server.
// (In `vite dev` the devUploads plugin in vite.config.ts serves them, because Vite
// answers URLs with file extensions before app routes run.)
export const Route = createFileRoute("/files/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const { env } = await import("@/server/env.server");
        if (env().STORAGE_DRIVER !== "local") return new Response("Not found", { status: 404 });
        const { readFile } = await import("node:fs/promises");
        const { assertValidKey } = await import("@/server/storage/types");
        const { LOCAL_UPLOAD_DIR } = await import("@/server/storage/index.server");
        const key = params._splat ?? "";
        try {
          assertValidKey(key);
          const body = await readFile(`${LOCAL_UPLOAD_DIR}/${key}`);
          const ext = key.split(".").pop() ?? "";
          return new Response(body, {
            headers: {
              "content-type": TYPES[ext] ?? "application/octet-stream",
              "cache-control": "public, max-age=3600",
            },
          });
        } catch {
          return new Response("Not found", { status: 404 });
        }
      },
    },
  },
});
