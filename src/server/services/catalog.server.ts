import { and, asc, count, desc, eq, inArray, isNotNull, isNull, type SQL } from "drizzle-orm";

import {
  CONTENT_KEYS,
  contentSchemas,
  defaultContent,
  type ContentKey,
  type ContentMap,
} from "@/shared/content";
import type {
  PublicPage,
  PublicProduct,
  PublicProductDetail,
  SiteShell,
  Taxon,
} from "@/shared/types";
import type { Db } from "../db/client.server";
import * as t from "../db/schema";
import { getPublicSettings } from "./settings.server";

/** Published = active and not archived. */
export const isPublished = () => and(eq(t.products.isActive, true), isNull(t.products.archivedAt));

export async function getAllContent(db: Db): Promise<ContentMap> {
  const rows = await db.select().from(t.content);
  const out = structuredClone(defaultContent) as Record<ContentKey, unknown>;
  for (const row of rows) {
    if (!CONTENT_KEYS.includes(row.key as ContentKey)) continue;
    const key = row.key as ContentKey;
    const parsed = contentSchemas[key].safeParse(row.value);
    if (parsed.success) out[key] = parsed.data;
  }
  return out as ContentMap;
}

async function taxons(
  db: Db,
  table: typeof t.categories | typeof t.ageGroups,
  fkCol: typeof t.products.categoryId,
): Promise<Taxon[]> {
  const rows = await db
    .select()
    .from(table)
    .where(eq(table.active, true))
    .orderBy(asc(table.sortOrder), asc(table.id));
  const counts = await db
    .select({ id: fkCol, n: count() })
    .from(t.products)
    .where(isPublished())
    .groupBy(fkCol);
  const byId = new Map(counts.map((c) => [c.id, c.n]));
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    imageUrl: r.imageUrl,
    productCount: byId.get(r.id) ?? 0,
  }));
}

export async function getSiteShell(db: Db): Promise<SiteShell> {
  const [settings, content, categories, ageGroups, reviews, dms, pms] = await Promise.all([
    getPublicSettings(db),
    getAllContent(db),
    taxons(db, t.categories, t.products.categoryId),
    taxons(db, t.ageGroups, t.products.ageGroupId),
    db
      .select()
      .from(t.reviews)
      .where(eq(t.reviews.active, true))
      .orderBy(asc(t.reviews.sortOrder), asc(t.reviews.id)),
    db
      .select()
      .from(t.deliveryMethods)
      .where(eq(t.deliveryMethods.active, true))
      .orderBy(asc(t.deliveryMethods.sortOrder), asc(t.deliveryMethods.id)),
    db
      .select()
      .from(t.paymentMethods)
      .where(eq(t.paymentMethods.active, true))
      .orderBy(asc(t.paymentMethods.sortOrder), asc(t.paymentMethods.id)),
  ]);
  return {
    settings,
    content,
    categories,
    ageGroups,
    reviews: reviews.map((r) => ({ id: r.id, quote: r.quote, author: r.author, role: r.role })),
    deliveryMethods: dms.map((m) => ({
      id: m.id,
      name: m.name,
      description: m.description,
      costCents: m.costCents,
      asksLocation: m.asksLocation,
      asksAddress: m.asksAddress,
      asksIdNumber: m.asksIdNumber,
      asksAgencyOffice: m.asksAgencyOffice,
    })),
    paymentMethods: pms.map((m) => ({ id: m.id, name: m.name, instructions: m.instructions })),
  };
}

type ProductRow = typeof t.products.$inferSelect & {
  images: (typeof t.productImages.$inferSelect)[];
  sizes: (typeof t.productSizes.$inferSelect)[];
  category: typeof t.categories.$inferSelect;
  ageGroup: typeof t.ageGroups.$inferSelect;
};

const productWith = {
  images: { orderBy: [asc(t.productImages.sortOrder), asc(t.productImages.id)] },
  sizes: { orderBy: [asc(t.productSizes.sortOrder), asc(t.productSizes.id)] },
  category: true as const,
  ageGroup: true as const,
};

function toPublic(p: ProductRow): PublicProduct {
  const available = p.sizes.find((s) => !s.soldOut);
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    priceCents: p.priceCents,
    compareAtCents: p.compareAtCents,
    imageUrl: p.images[0]?.url ?? null,
    category: { name: p.category.name, slug: p.category.slug },
    ageGroup: { name: p.ageGroup.name, slug: p.ageGroup.slug },
    isNew: p.isNew,
    soldOut: !available,
    defaultSize: available?.label ?? null,
  };
}

function toDetail(p: ProductRow): PublicProductDetail {
  return {
    ...toPublic(p),
    description: p.description,
    images: p.images.map((i) => ({ url: i.url, alt: i.alt || p.name })),
    sizes: p.sizes.map((s) => ({ label: s.label, soldOut: s.soldOut })),
  };
}

export type ProductFilters = {
  category?: string | undefined;
  age?: string | undefined;
  sort?: "low" | "high" | undefined;
  tab?: "new" | "sale" | undefined;
  featured?: boolean | undefined;
};

export async function listPublicProducts(db: Db, f: ProductFilters): Promise<PublicProduct[]> {
  const where: SQL[] = [isPublished()!];
  if (f.tab === "new") where.push(eq(t.products.isNew, true));
  if (f.tab === "sale") where.push(isNotNull(t.products.compareAtCents));
  if (f.featured) where.push(eq(t.products.isFeatured, true));
  if (f.category) {
    const [c] = await db
      .select({ id: t.categories.id })
      .from(t.categories)
      .where(eq(t.categories.slug, f.category));
    if (!c) return [];
    where.push(eq(t.products.categoryId, c.id));
  }
  if (f.age) {
    const [a] = await db
      .select({ id: t.ageGroups.id })
      .from(t.ageGroups)
      .where(eq(t.ageGroups.slug, f.age));
    if (!a) return [];
    where.push(eq(t.products.ageGroupId, a.id));
  }
  const orderBy =
    f.sort === "low"
      ? [asc(t.products.priceCents)]
      : f.sort === "high"
        ? [desc(t.products.priceCents)]
        : [asc(t.products.sortOrder), desc(t.products.id)];
  const rows = await db.query.products.findMany({
    where: and(...where),
    with: productWith,
    orderBy,
  });
  return rows.map(toPublic);
}

export async function getPublicProduct(db: Db, slug: string): Promise<PublicProductDetail | null> {
  const p = await db.query.products.findFirst({
    where: and(eq(t.products.slug, slug), isPublished()),
    with: productWith,
  });
  return p ? toDetail(p) : null;
}

/** Products for the cart; unpublished ones are simply absent from the result. */
export async function getCartProducts(db: Db, ids: number[]): Promise<PublicProductDetail[]> {
  if (!ids.length) return [];
  const rows = await db.query.products.findMany({
    where: and(inArray(t.products.id, ids), isPublished()),
    with: productWith,
  });
  return rows.map(toDetail);
}

export async function getPublicPage(db: Db, slug: string): Promise<PublicPage | null> {
  const [p] = await db
    .select()
    .from(t.pages)
    .where(and(eq(t.pages.slug, slug), eq(t.pages.visible, true)));
  return p
    ? {
        slug: p.slug,
        title: p.title,
        body: p.body,
        imageUrl: p.imageUrl,
        seoTitle: p.seoTitle,
        seoDescription: p.seoDescription,
      }
    : null;
}
