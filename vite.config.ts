import { defineConfig, loadEnv } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsConfigPaths from "vite-tsconfig-paths";
import { nitro } from "nitro/vite";
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { Plugin } from "vite";

const TYPES: Record<string, string> = { webp: "image/webp", jpg: "image/jpeg", png: "image/png" };

/** Dev only: serve local-driver uploads (.uploads/) at /files/*. */
function devUploads(): Plugin {
  const root = path.resolve(".uploads");
  return {
    name: "kidloo-dev-uploads",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use("/files", async (req, res, next) => {
        const key = decodeURIComponent((req.url ?? "").split("?")[0]!.replace(/^\//, ""));
        if (key.includes("..")) return next();
        try {
          const body = await readFile(path.join(root, key));
          res.setHeader(
            "content-type",
            TYPES[key.split(".").pop() ?? ""] ?? "application/octet-stream",
          );
          res.end(body);
        } catch {
          next();
        }
      });
    },
  };
}

// Nitro picks the `vercel` preset automatically when building on Vercel (VERCEL=1),
// and a Node server preset everywhere else.
export default defineConfig(({ mode }) => {
  // Server code reads process.env; expose .env / .env.local to it in dev (Vercel sets real env vars).
  for (const [k, v] of Object.entries(loadEnv(mode, process.cwd(), ""))) process.env[k] ??= v;
  return {
    server: { port: 3000 },
    plugins: [devUploads(), tsConfigPaths(), tanstackStart(), nitro(), viteReact(), tailwindcss()],
  };
});
