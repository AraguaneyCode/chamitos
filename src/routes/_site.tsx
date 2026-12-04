import { createFileRoute, Outlet } from "@tanstack/react-router";

import { Footer, Header } from "@/components/site/Layout";
import { CartProvider } from "@/lib/cart";
import { shellQuery } from "@/lib/site";

export const Route = createFileRoute("/_site")({
  loader: ({ context }) => context.queryClient.ensureQueryData(shellQuery),
  component: SiteLayout,
});

function SiteLayout() {
  return (
    <CartProvider>
      <Header />
      <main>
        <Outlet />
      </main>
      <Footer />
    </CartProvider>
  );
}
