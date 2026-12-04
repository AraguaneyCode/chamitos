import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
const router = () => createRouter({ routeTree, context: { queryClient: new QueryClient() } });

describe("App routing", () => {
  it.each([
    "/",
    "/tienda",
    "/productos/x",
    "/carrito",
    "/checkout",
    "/pedido/abc",
    "/nosotros",
    "/contacto",
    "/p/envios",
    "/admin/login",
  ])("matches a page for %s", (path) => {
    const matches = router().matchRoutes(path);
    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
    expect(matches.at(-1)?.routeId).not.toMatch(/\/\$$/); // not a catch-all
  });

  it.each([
    ["/shop", "/tienda"],
    ["/about", "/nosotros"],
    ["/cart", "/carrito"],
    ["/contact", "/contacto"],
    ["/products/abc", "/productos/abc"],
  ])("%s redirects to %s", async (from, to) => {
    const r = router();
    const match = r.matchRoutes(from).at(-1)!;
    const route = r.routesById[match.routeId as keyof typeof r.routesById] as {
      options: { beforeLoad?: (a: unknown) => unknown };
    };
    let thrown: unknown;
    try {
      await route.options.beforeLoad?.({
        params: match.params,
        search: { category: "x" },
        location: { search: { category: "x" } },
      });
    } catch (e) {
      thrown = e;
    }
    const opts = (
      thrown as { options?: { to?: string; href?: string; params?: Record<string, string> } }
    )?.options;
    expect(opts?.to?.replace("$slug", opts.params?.["slug"] ?? "")).toBe(to);
  });
});
