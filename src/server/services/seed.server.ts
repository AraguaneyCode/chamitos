import { readFile } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";

import { CONTENT_KEYS, defaultContent, type ContentMap } from "@/shared/content";
import type { Db } from "../db/client.server";
import * as t from "../db/schema";
import type { StorageDriver } from "../storage/types";
import {
  seedAgeGroups,
  seedCategories,
  seedDeliveryMethods,
  seedPages,
  seedPaymentMethods,
  seedProducts,
  seedReviews,
  type SeedImage,
} from "./seed-data";

const IMAGES: SeedImage[] = ["hero", "age2", "age4", "p3", "p6"];

/** Loads the starting store. Does nothing if the store was already seeded (settings row exists). */
export async function seed(db: Db, storage: StorageDriver, imagesDir: string): Promise<void> {
  const existing = await db.select({ id: t.settings.id }).from(t.settings).limit(1);
  if (existing.length) return;

  const img = {} as Record<SeedImage, { url: string; key: string }>;
  for (const name of IMAGES) {
    const key = `seed/${name}.jpg`;
    const body = new Uint8Array(await readFile(path.join(imagesDir, `${name}.jpg`)));
    img[name] = { url: await storage.put(key, body, "image/jpeg"), key };
  }

  await db.transaction(async (tx) => {
    await tx
      .insert(t.settings)
      .values({ id: 1, storeName: "Kidloo", contactEmail: "hola@kidloo.shop" });

    const content: ContentMap = structuredClone(defaultContent);
    content["home.hero"].image = img.hero;
    content["home.offer"].image = img.age4;
    content["home.instagram"].images = [img.p6, img.p3, img.hero, img.age4, img.age2];
    await tx.insert(t.content).values(CONTENT_KEYS.map((key) => ({ key, value: content[key] })));

    const catIds = new Map<string, number>();
    for (const [i, c] of seedCategories.entries()) {
      const [row] = await tx
        .insert(t.categories)
        .values({ ...c, sortOrder: i })
        .$returningId();
      catIds.set(c.slug, row!.id);
    }
    const ages = new Map<string, { id: number; sizes: string[] }>();
    for (const [i, a] of seedAgeGroups.entries()) {
      const [row] = await tx
        .insert(t.ageGroups)
        .values({
          name: a.name,
          slug: a.slug,
          imageUrl: img[a.image].url,
          imageKey: img[a.image].key,
          sortOrder: i,
        })
        .$returningId();
      ages.set(a.slug, { id: row!.id, sizes: a.sizes });
    }

    for (const [i, p] of seedProducts.entries()) {
      const age = ages.get(p.age)!;
      const [row] = await tx
        .insert(t.products)
        .values({
          slug: p.slug,
          name: p.name,
          description: p.description,
          priceCents: p.priceCents,
          compareAtCents: p.compareAtCents ?? null,
          categoryId: catIds.get(p.category)!,
          ageGroupId: age.id,
          isNew: p.isNew,
          isFeatured: true,
          sortOrder: i,
        })
        .$returningId();
      await tx.insert(t.productImages).values({
        productId: row!.id,
        url: img[p.image].url,
        storageKey: img[p.image].key,
        alt: p.name,
      });
      await tx
        .insert(t.productSizes)
        .values(age.sizes.map((label, j) => ({ productId: row!.id, label, sortOrder: j })));
    }

    await tx.insert(t.reviews).values(seedReviews.map((r, i) => ({ ...r, sortOrder: i })));
    await tx.insert(t.pages).values(
      seedPages.map((p) => ({
        slug: p.slug,
        title: p.title,
        body: p.body,
        imageUrl: p.image ? img[p.image].url : null,
      })),
    );
    await tx
      .insert(t.deliveryMethods)
      .values(seedDeliveryMethods.map((m, i) => ({ ...m, sortOrder: i })));
    await tx
      .insert(t.paymentMethods)
      .values(seedPaymentMethods.map((m, i) => ({ ...m, sortOrder: i })));
  });
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

/** Creates the owner account, or resets its name/password if the email already exists. */
export async function createOrResetOwner(
  db: Db,
  email: string,
  name: string,
  password: string,
): Promise<void> {
  const normalized = email.trim().toLowerCase();
  const passwordHash = await hashPassword(password);
  const [existing] = await db.select().from(t.adminUsers).where(eq(t.adminUsers.email, normalized));
  if (existing) {
    await db
      .update(t.adminUsers)
      .set({ name, passwordHash, active: true })
      .where(eq(t.adminUsers.id, existing.id));
    await db.delete(t.adminSessions).where(eq(t.adminSessions.adminUserId, existing.id));
  } else {
    await db.insert(t.adminUsers).values({ email: normalized, name, passwordHash, isOwner: true });
  }
}
