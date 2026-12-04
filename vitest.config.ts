import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "node:path";

const alias = { "@": path.resolve(__dirname, "./src") };

export default defineConfig({
  resolve: { alias },
  test: {
    projects: [
      {
        plugins: [react()],
        resolve: { alias },
        test: {
          name: "client",
          environment: "jsdom",
          globals: true,
          setupFiles: ["./src/test/setup.ts"],
          include: ["src/**/*.test.tsx"],
        },
      },
      {
        resolve: { alias },
        test: {
          name: "server",
          environment: "node",
          globals: true,
          setupFiles: ["./src/server/test/setup.ts"],
          include: [
            "src/server/**/*.test.ts",
            "src/shared/**/*.test.ts",
            "src/components/**/*.test.ts",
          ],
          fileParallelism: false,
          testTimeout: 20_000,
          hookTimeout: 60_000,
        },
      },
    ],
  },
});
