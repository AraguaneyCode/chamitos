import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { setupRouterSsrQueryIntegration } from "@tanstack/react-router-ssr-query";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  // One client per request: a module-level QueryClient leaks cached data between SSR requests.
  // An admin server function throws "UNAUTHORIZED" when the session is gone: go to login.
  const onError = (error: unknown) => {
    if (
      typeof window !== "undefined" &&
      error instanceof Error &&
      error.message === "UNAUTHORIZED"
    ) {
      window.location.href = `/admin/login?next=${encodeURIComponent(window.location.pathname)}`;
    }
  };
  const queryClient = new QueryClient({
    defaultOptions: { queries: { staleTime: 60_000 } },
    queryCache: new QueryCache({ onError }),
    mutationCache: new MutationCache({ onError }),
  });

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Lets Query own freshness; set caching defaults on the QueryClient, not the router.
    defaultPreloadStaleTime: 0,
  });

  // Streams the server's query cache into the HTML so the client hydrates with the same data
  // the loaders fetched (no hydration mismatch, no second fetch).
  setupRouterSsrQueryIntegration({ router, queryClient });

  return router;
};
