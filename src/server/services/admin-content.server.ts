import { and, asc, eq, ne } from "drizzle-orm";

import { contentSchemas, type ContentKey, type ContentValue } from "@/shared/content";
import {
  pageInputSchema,
  reviewInputSchema,
  type PageInput,
  type ReviewInput,
} from "@/shared/product";
import { slugify } from "@/shared/slug";
import type { Db } from "../db/client.server";
import { content, pages, reviews } from "../db/schema";
import { getAllContent } from "./catalog.server";

/** Pages the storefront links to by fixed URL; their slug can't change and they can't be deleted. */
export const PROTECTED_PAGES = ["nosotros"];

export async function getContent<K extends ContentKey>(db: Db, key: K): Promise<ContentValue<K>> {
  return (await getAllContent(db))[key];
}

export async function saveContent<K extends ContentKey>(
  db: Db,
  key: K,
  value: unknown,
): Promise<ContentValue<K>> {
  const parsed = contentSchemas[key].parse(value) as ContentValue<K>;
  await db
    .insert(content)
    .values({ key, value: parsed })
    .onDuplicateKeyUpdate({ set: { value: parsed } });
  return parsed;
}

export type AdminPage = typeof pages.$inferSelect;

export const listPages = (db: Db) => db.select().from(pages).orderBy(asc(pages.title));

export async function getPage(db: Db, slug: string): Promise<AdminPage | null> {
  const [p] = await db.select().from(pages).where(eq(pages.slug, slug));
  return p ?? null;
}

export async function savePage(db: Db, raw: PageInput): Promise<AdminPage> {
  const input = pageInputSchema.parse(raw);
  const existing = input.id
    ? (await db.select().from(pages).where(eq(pages.id, input.id)))[0]
    : undefined;
  if (input.id && !existing) throw new Error("NOT_FOUND");
  let slug: string;
  if (existing && PROTECTED_PAGES.includes(existing.slug)) slug = existing.slug;
  else if (input.slug) {
    slug = slugify(input.slug);
    const clash = await db
      .select({ id: pages.id })
      .from(pages)
      .where(and(eq(pages.slug, slug), input.id ? ne(pages.id, input.id) : undefined));
    if (clash.length) throw new Error("SLUG_TAKEN");
  } else {
    const base = slugify(input.title);
    const taken = new Set((await db.select({ slug: pages.slug }).from(pages)).map((p) => p.slug));
    slug = base;
    for (let i = 2; taken.has(slug); i++) slug = `${base}-${i}`;
  }
  const values = {
    slug,
    title: input.title,
    body: input.body,
    imageUrl: input.imageUrl,
    visible: input.visible,
    seoTitle: input.seoTitle,
    seoDescription: input.seoDescription,
  };
  if (existing) await db.update(pages).set(values).where(eq(pages.id, existing.id));
  else await db.insert(pages).values(values);
  return (await getPage(db, slug))!;
}

export async function deletePage(
  db: Db,
  slug: string,
): Promise<{ ok: true } | { ok: false; code: "PROTECTED" }> {
  if (PROTECTED_PAGES.includes(slug)) return { ok: false, code: "PROTECTED" };
  await db.delete(pages).where(eq(pages.slug, slug));
  return { ok: true };
}

export type AdminReview = typeof reviews.$inferSelect;

export const listReviews = (db: Db) =>
  db.select().from(reviews).orderBy(asc(reviews.sortOrder), asc(reviews.id));

export async function saveReview(db: Db, raw: ReviewInput): Promise<AdminReview> {
  const input = reviewInputSchema.parse(raw);
  const values = {
    quote: input.quote,
    author: input.author,
    role: input.role,
    active: input.active,
  };
  let id = input.id;
  if (id) await db.update(reviews).set(values).where(eq(reviews.id, id));
  else
    [{ id }] = (await db
      .insert(reviews)
      .values({ ...values, sortOrder: 999 })
      .$returningId()) as [{ id: number }];
  return (await db.select().from(reviews).where(eq(reviews.id, id!)))[0]!;
}

export async function deleteReview(db: Db, id: number): Promise<void> {
  await db.delete(reviews).where(eq(reviews.id, id));
}

export async function reorderReviews(db: Db, ids: number[]): Promise<void> {
  await db.transaction(async (tx) => {
    for (const [i, id] of ids.entries())
      await tx.update(reviews).set({ sortOrder: i }).where(eq(reviews.id, id));
  });
}
