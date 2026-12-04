import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";

import type { ProductInput } from "@/shared/product";
import type { Db } from "../db/client.server";
import { ageGroups, categories, products } from "../db/schema";
import { placeOrder, seededDb } from "../test/store";
import {
  deleteAgeGroup,
  deleteCategory,
  getAdminProduct,
  listAdminProducts,
  listTaxonsAdmin,
  reorderProducts,
  saveCategory,
  saveProduct,
  setArchived,
} from "./admin-catalog.server";
import { getOrder } from "./admin-orders.server";
import { listPublicProducts } from "./catalog.server";

let db: Db;
let input: ProductInput;
beforeEach(async () => {
  db = await seededDb();
  const [cat] = await db.select().from(categories).limit(1);
  const [age] = await db.select().from(ageGroups).limit(1);
  input = {
    name: "Suéter menta",
    description: "Suave",
    priceCents: 3000,
    compareAtCents: null,
    categoryId: cat!.id,
    ageGroupId: age!.id,
    isActive: true,
    isFeatured: false,
    isNew: true,
    images: [{ url: "/files/products/2026/a.webp", key: "products/2026/a.webp", alt: "" }],
    sizes: [{ label: "1-2A", soldOut: false }],
  };
});

describe("saveProduct", () => {
  it("slug auto-generated and de-duplicated", async () => {
    const a = await saveProduct(db, input);
    const b = await saveProduct(db, input);
    expect(a.product.slug).toBe("sueter-menta");
    expect(b.product.slug).toBe("sueter-menta-2");
  });

  it("compareAt must exceed price", async () => {
    await expect(saveProduct(db, { ...input, compareAtCents: 3000 })).rejects.toThrow();
  });

  it("at least one size required", async () => {
    await expect(saveProduct(db, { ...input, sizes: [] })).rejects.toThrow();
  });

  it("updates images and sizes, reporting removed storage keys", async () => {
    const { product } = await saveProduct(db, input);
    const r = await saveProduct(db, {
      ...input,
      id: product.id,
      name: "Suéter menta claro",
      images: [{ url: "/files/products/2026/b.webp", key: "products/2026/b.webp", alt: "Frente" }],
      sizes: [
        { label: "2-3A", soldOut: true },
        { label: "1-2A", soldOut: false },
      ],
    });
    expect(r.removedKeys).toEqual(["products/2026/a.webp"]);
    expect(r.product.slug).toBe("sueter-menta");
    expect(r.product.sizes.map((s) => s.label)).toEqual(["2-3A", "1-2A"]);
    expect((await getAdminProduct(db, product.id))!.images[0]!.alt).toBe("Frente");
  });
});

describe("shared images", () => {
  it("does not report storage keys still used elsewhere (seed images are shared)", async () => {
    const [p] = await db
      .select()
      .from(products)
      .where(eq(products.slug, "enterizo-osito-invierno"));
    const current = (await getAdminProduct(db, p!.id))!;
    const r = await saveProduct(db, {
      ...input,
      id: p!.id,
      name: current.name,
      categoryId: current.categoryId,
      ageGroupId: current.ageGroupId,
      images: [{ url: "/files/products/2026/new.webp", key: "products/2026/new.webp", alt: "" }],
    });
    expect(r.removedKeys).toEqual([]); // seed/p3.jpg is still used by another product, an age tile and Instagram
  });
});

describe("archive", () => {
  it("archived product hidden from public list but kept in orders", async () => {
    const n = await placeOrder(db);
    const [p] = await db.select().from(products).where(eq(products.slug, "sueter-punto-menta"));
    await setArchived(db, p!.id, true);
    expect((await listPublicProducts(db, {})).some((x) => x.id === p!.id)).toBe(false);
    expect((await listAdminProducts(db, {})).some((x) => x.id === p!.id)).toBe(false);
    expect(
      (await listAdminProducts(db, { includeArchived: true })).some((x) => x.id === p!.id),
    ).toBe(true);
    expect((await getOrder(db, n))!.items[0]!.name).toBe("Suéter de punto menta");
  });
});

describe("reorder", () => {
  it("reorder persists sort_order", async () => {
    const list = await listAdminProducts(db, {});
    const reversed = list.map((p) => p.id).reverse();
    await reorderProducts(db, reversed);
    expect((await listAdminProducts(db, {})).map((p) => p.id)).toEqual(reversed);
  });
});

describe("taxons", () => {
  it("deleting category with products → IN_USE with count", async () => {
    const [tejidos] = await db.select().from(categories).where(eq(categories.slug, "tejidos"));
    expect(await deleteCategory(db, tejidos!.id)).toEqual({ ok: false, code: "IN_USE", count: 2 });
    const [age] = await db.select().from(ageGroups).limit(1);
    expect((await deleteAgeGroup(db, age!.id)).ok).toBe(false);
  });

  it("creates, lists with counts, deletes an empty category", async () => {
    const c = await saveCategory(db, {
      name: "Pijamas",
      active: true,
      imageUrl: null,
      imageKey: null,
    });
    expect(c.slug).toBe("pijamas");
    const list = await listTaxonsAdmin(db, "categories");
    expect(list.find((x) => x.id === c.id)?.productCount).toBe(0);
    expect(await deleteCategory(db, c.id)).toEqual({ ok: true });
  });
});
