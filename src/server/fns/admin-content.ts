import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { CONTENT_KEYS, type ContentKey } from "@/shared/content";
import { pageInputSchema, reviewInputSchema } from "@/shared/product";
import { getDb } from "../db/client.server";
import {
  deletePage,
  deleteReview,
  getPage,
  listPages,
  listReviews,
  reorderReviews,
  savePage,
  saveContent,
  saveReview,
} from "../services/admin-content.server";
import { getAllContent } from "../services/catalog.server";
import { adminMiddleware } from "./admin-middleware";

const keyEnum = z.enum(CONTENT_KEYS as [ContentKey, ...ContentKey[]]);

export const getContentFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(() => getAllContent(getDb()));

export const saveContentFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ key: keyEnum, value: z.json() }))
  .handler(async ({ data }) => {
    await saveContent(getDb(), data.key, data.value);
    return { ok: true };
  });

export const listPagesFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(() => listPages(getDb()));

export const getPageFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ slug: z.string().max(120) }))
  .handler(({ data }) => getPage(getDb(), data.slug));

export const savePageFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(pageInputSchema)
  .handler(({ data }) => savePage(getDb(), data));

export const deletePageFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ slug: z.string().max(120) }))
  .handler(({ data }) => deletePage(getDb(), data.slug));

export const listReviewsFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .handler(() => listReviews(getDb()));

export const saveReviewFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(reviewInputSchema)
  .handler(({ data }) => saveReview(getDb(), data));

export const deleteReviewFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ id: z.number().int().positive() }))
  .handler(async ({ data }) => {
    await deleteReview(getDb(), data.id);
    return { ok: true };
  });

export const reorderReviewsFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ ids: z.array(z.number().int().positive()).max(200) }))
  .handler(async ({ data }) => {
    await reorderReviews(getDb(), data.ids);
    return { ok: true };
  });
