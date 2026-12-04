import { and, asc, count, desc, eq, inArray, isNull, like, ne, or, type SQL } from "drizzle-orm";

import {
  productInputSchema,
  taxonInputSchema,
  type ProductInput,
  type TaxonInput,
} from "@/shared/product";
import { slugify } from "@/shared/slug";
import type { AdminProduct } from "@/shared/types";
import type { Db } from "../db/client.server";
import * as t from "../db/schema";

type AnyTable = typeof t.products | typeof t.categories | typeof t.ageGroups;

/** First free slug: base, base-2, base-3… (ignoring the row being edited). */
async function uniqueSlug(
  db: Db,
  table: AnyTable,
  base: string,
  exceptId?: number,
): Promise<string> {
  const rows = await db
    .select({ slug: table.slug })
    .from(table)
    .where(
      and(
        or(eq(table.slug, base), like(table.slug, `${base}-%`)),
        exceptId ? ne(table.id, exceptId) : undefined,
      ),
    );
  const taken = new Set(rows.map((r) => r.slug));
  if (!taken.has(base)) return base;
  for (let i = 2; ; i++) if (!taken.has(`${base}-${i}`)) return `${base}-${i}`;
}

const productWith = {
  images: { orderBy: [asc(t.productImages.sortOrder), asc(t.productImages.id)] },
  sizes: { orderBy: [asc(t.productSizes.sortOrder), asc(t.productSizes.id)] },
  category: true as const,
};

function toAdmin(p: NonNullable<Awaited<ReturnType<typeof loadProduct>>>): AdminProduct {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    description: p.description,
    priceCents: p.priceCents,
    compareAtCents: p.compareAtCents,
    categoryId: p.categoryId,
    ageGroupId: p.ageGroupId,
    isActive: p.isActive,
    isFeatured: p.isFeatured,
    isNew: p.isNew,
    sortOrder: p.sortOrder,
    archivedAt: p.archivedAt?.toISOString() ?? null,
    images: p.images.map((i) => ({ url: i.url, key: i.storageKey, alt: i.alt })),
    sizes: p.sizes.map((s) => ({ label: s.label, soldOut: s.soldOut })),
    categoryName: p.category.name,
    soldOut: p.sizes.every((s) => s.soldOut),
  };
}

const loadProduct = (db: Db, id: number) =>
  db.query.products.findFirst({ where: eq(t.products.id, id), with: productWith });

export async function listAdminProducts(
  db: Db,
  f: {
    q?: string | undefined;
    categoryId?: number | undefined;
    includeArchived?: boolean | undefined;
  },
): Promise<AdminProduct[]> {
  const where: SQL[] = [];
  if (!f.includeArchived) where.push(isNull(t.products.archivedAt));
  if (f.categoryId) where.push(eq(t.products.categoryId, f.categoryId));
  if (f.q?.trim()) where.push(like(t.products.name, `%${f.q.trim()}%`));
  const rows = await db.query.products.findMany({
    where: where.length ? and(...where) : undefined,
    with: productWith,
    orderBy: [asc(t.products.sortOrder), desc(t.products.id)],
  });
  return rows.map(toAdmin);
}

export async function getAdminProduct(db: Db, id: number): Promise<AdminProduct | null> {
  const p = await loadProduct(db, id);
  return p ? toAdmin(p) : null;
}

/** Creates or updates a product with its images and sizes. Returns storage keys no longer used. */
export async function saveProduct(
  db: Db,
  raw: ProductInput,
): Promise<{ product: AdminProduct; removedKeys: string[] }> {
  const input = productInputSchema.parse(raw);
  let removedKeys: string[] = [];
  const id = await db.transaction(async (tx) => {
    const txDb = tx as unknown as Db;
    let productId = input.id;
    const existing = productId ? await loadProduct(txDb, productId) : undefined;
    if (productId && !existing) throw new Error("NOT_FOUND");
    const slug = await uniqueSlug(
      txDb,
      t.products,
      slugify(input.slug || existing?.slug || input.name),
      productId,
    );
    const values = {
      slug,
      name: input.name,
      description: input.description,
      priceCents: input.priceCents,
      compareAtCents: input.compareAtCents,
      categoryId: input.categoryId,
      ageGroupId: input.ageGroupId,
      isActive: input.isActive,
      isFeatured: input.isFeatured,
      isNew: input.isNew,
    };
    if (productId) {
      await tx.update(t.products).set(values).where(eq(t.products.id, productId));
      const kept = new Set(input.images.map((i) => i.key).filter(Boolean));
      removedKeys = (existing?.images ?? [])
        .map((i) => i.storageKey)
        .filter((k): k is string => !!k && !kept.has(k));
      await tx.delete(t.productImages).where(eq(t.productImages.productId, productId));
      await tx.delete(t.productSizes).where(eq(t.productSizes.productId, productId));
    } else {
      // New products go first in the list.
      const [first] = await tx
        .select({ sortOrder: t.products.sortOrder })
        .from(t.products)
        .orderBy(asc(t.products.sortOrder))
        .limit(1);
      const [row] = await tx
        .insert(t.products)
        .values({ ...values, sortOrder: (first?.sortOrder ?? 0) - 1 })
        .$returningId();
      productId = row!.id;
    }
    if (input.images.length) {
      await tx.insert(t.productImages).values(
        input.images.map((i, n) => ({
          productId: productId!,
          url: i.url,
          storageKey: i.key ?? null,
          alt: i.alt,
          sortOrder: n,
        })),
      );
    }
    await tx.insert(t.productSizes).values(
      input.sizes.map((s, n) => ({
        productId: productId!,
        label: s.label,
        soldOut: s.soldOut,
        sortOrder: n,
      })),
    );
    return productId;
  });
  const used = await keysStillUsed(db, removedKeys);
  return {
    product: (await getAdminProduct(db, id))!,
    removedKeys: removedKeys.filter((k) => !used.has(k)),
  };
}

export async function setArchived(db: Db, id: number, archived: boolean): Promise<void> {
  await db
    .update(t.products)
    .set({ archivedAt: archived ? new Date() : null })
    .where(eq(t.products.id, id));
}

async function reorder(db: Db, table: AnyTable, ids: number[]) {
  await db.transaction(async (tx) => {
    for (const [i, id] of ids.entries())
      await tx.update(table).set({ sortOrder: i }).where(eq(table.id, id));
  });
}
export const reorderProducts = (db: Db, ids: number[]) => reorder(db, t.products, ids);

// ── Categories & age groups ──────────────────────────────────────────────
export type TaxonKind = "categories" | "ageGroups";
const tableOf = (k: TaxonKind) => (k === "categories" ? t.categories : t.ageGroups);
const fkOf = (k: TaxonKind) => (k === "categories" ? t.products.categoryId : t.products.ageGroupId);

export type AdminTaxon = {
  id: number;
  name: string;
  slug: string;
  imageUrl: string | null;
  imageKey: string | null;
  active: boolean;
  productCount: number;
};

export async function listTaxonsAdmin(db: Db, kind: TaxonKind): Promise<AdminTaxon[]> {
  const table = tableOf(kind);
  const fk = fkOf(kind);
  const [rows, counts] = await Promise.all([
    db.select().from(table).orderBy(asc(table.sortOrder), asc(table.id)),
    db
      .select({ id: fk, n: count() })
      .from(t.products)
      .where(isNull(t.products.archivedAt))
      .groupBy(fk),
  ]);
  const byId = new Map(counts.map((c) => [c.id, c.n]));
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    imageUrl: r.imageUrl,
    imageKey: r.imageKey,
    active: r.active,
    productCount: byId.get(r.id) ?? 0,
  }));
}

async function saveTaxon(db: Db, kind: TaxonKind, raw: TaxonInput): Promise<AdminTaxon> {
  const input = taxonInputSchema.parse(raw);
  const table = tableOf(kind);
  const slug = await uniqueSlug(db, table, slugify(input.slug || input.name), input.id);
  const values = {
    name: input.name,
    slug,
    imageUrl: input.imageUrl,
    imageKey: input.imageKey,
    active: input.active,
  };
  let id = input.id;
  if (id) await db.update(table).set(values).where(eq(table.id, id));
  else {
    const [row] = await db
      .insert(table)
      .values({ ...values, sortOrder: 999 })
      .$returningId();
    id = row!.id;
  }
  return (await listTaxonsAdmin(db, kind)).find((x) => x.id === id)!;
}
export const saveCategory = (db: Db, input: TaxonInput) => saveTaxon(db, "categories", input);
export const saveAgeGroup = (db: Db, input: TaxonInput) => saveTaxon(db, "ageGroups", input);
export const reorderTaxons = (db: Db, kind: TaxonKind, ids: number[]) =>
  reorder(db, tableOf(kind), ids);

/** Refuses while any product (archived included — they're kept for orders) still uses it. */
async function deleteTaxon(
  db: Db,
  kind: TaxonKind,
  id: number,
): Promise<{ ok: true } | { ok: false; code: "IN_USE"; count: number }> {
  const [{ n }] = (await db
    .select({ n: count() })
    .from(t.products)
    .where(eq(fkOf(kind), id))) as [{ n: number }];
  if (n > 0) return { ok: false, code: "IN_USE", count: n };
  await db.delete(tableOf(kind)).where(eq(tableOf(kind).id, id));
  return { ok: true };
}
export const deleteCategory = (db: Db, id: number) => deleteTaxon(db, "categories", id);
export const deleteAgeGroup = (db: Db, id: number) => deleteTaxon(db, "ageGroups", id);

/**
 * Storage keys that something else still points at. Seed images are shared by several products,
 * age-group tiles and CMS blocks, so a key is only safe to delete when nothing references it.
 */
export async function keysStillUsed(db: Db, keys: string[]): Promise<Set<string>> {
  const used = new Set<string>();
  if (!keys.length) return used;
  const [imgs, cats, ages, contentRows, pageRows, [store]] = await Promise.all([
    db
      .select({ k: t.productImages.storageKey })
      .from(t.productImages)
      .where(inArray(t.productImages.storageKey, keys)),
    db
      .select({ k: t.categories.imageKey })
      .from(t.categories)
      .where(inArray(t.categories.imageKey, keys)),
    db
      .select({ k: t.ageGroups.imageKey })
      .from(t.ageGroups)
      .where(inArray(t.ageGroups.imageKey, keys)),
    db.select({ v: t.content.value }).from(t.content),
    db.select({ u: t.pages.imageUrl }).from(t.pages),
    db.select({ u: t.settings.logoUrl }).from(t.settings),
  ]);
  for (const r of [...imgs, ...cats, ...ages]) if (r.k) used.add(r.k);
  const text = [
    JSON.stringify(contentRows.map((r) => r.v)),
    ...pageRows.map((r) => r.u ?? ""),
    store?.u ?? "",
  ].join("\n");
  for (const k of keys) if (text.includes(k)) used.add(k);
  return used;
}
