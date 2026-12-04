import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CartProvider } from "@/lib/cart";
import type { PublicProduct } from "@/shared/types";
import { ProductCard } from "./ProductCard";

const base: PublicProduct = {
  id: 1,
  slug: "enterizo",
  name: "Enterizo osito",
  priceCents: 4800,
  compareAtCents: 6000,
  imageUrl: "/x.jpg",
  category: { name: "Abrigos", slug: "abrigos" },
  ageGroup: { name: "6-12 meses", slug: "6-12" },
  isNew: false,
  soldOut: false,
  defaultSize: "6-9M",
};

async function renderCard(p: PublicProduct) {
  const root = createRootRoute({
    component: () => (
      <CartProvider>
        <ProductCard p={p} />
      </CartProvider>
    ),
  });
  const slug = createRoute({ getParentRoute: () => root, path: "/productos/$slug" });
  const router = createRouter({
    routeTree: root.addChildren([slug]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  render(<RouterProvider router={router} />);
  await screen.findByText(p.name);
}

describe("ProductCard", () => {
  it("shows price and struck compare-at price", async () => {
    await renderCard(base);
    expect(screen.getByText("$48,00")).toBeInTheDocument();
    expect(screen.getByText("$60,00")).toHaveClass("line-through");
    expect(screen.getByRole("button", { name: /Agregar Enterizo osito/ })).toBeEnabled();
  });

  it('shows "Agotado" and disables the add button when sold out', async () => {
    await renderCard({ ...base, soldOut: true, defaultSize: null });
    expect(screen.getByText("Agotado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Agregar Enterizo osito/ })).toBeDisabled();
  });
});
