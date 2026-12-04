import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { productInputSchema, taxonInputSchema } from "@/shared/product";
import { getDb } from "../db/client.server";
import {
  deleteAgeGroup,
  deleteCategory,
  getAdminProduct,
  listAdminProducts,
  listTaxonsAdmin,
  reorderProducts,
  reorderTaxons,
  saveAgeGroup,
  saveCategory,
  saveProduct,
  setArchived,
} from "../services/admin-catalog.server";
import { getStorage } from "../storage/index.server";
import { adminMiddleware } from "./admin-middleware";

const ids = z.object({ ids: z.array(z.number().int().positive()).max(1000) });
const kind = z.enum(["categories", "ageGroups"]);

export const listProductsFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .inputValidator(
    z.object({
      q: z.string().max(100).optional(),
      categoryId: z.number().int().optional(),
      includeArchived: z.boolean().optional(),
    }),
  )
  .handler(({ data }) => listAdminProducts(getDb(), data));

export const getProductFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ id: z.number().int().positive() }))
  .handler(({ data }) => getAdminProduct(getDb(), data.id));

export const saveProductFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(productInputSchema)
  .handler(async ({ data }) => {
    const { product, removedKeys } = await saveProduct(getDb(), data);
    await Promise.allSettled(removedKeys.map((k) => getStorage().delete(k)));
    return product;
  });

export const setArchivedFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ id: z.number().int().positive(), archived: z.boolean() }))
  .handler(async ({ data }) => {
    await setArchived(getDb(), data.id, data.archived);
    return { ok: true };
  });

export const reorderProductsFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(ids)
  .handler(async ({ data }) => {
    await reorderProducts(getDb(), data.ids);
    return { ok: true };
  });

export const listTaxonsFn = createServerFn({ method: "GET" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ kind }))
  .handler(({ data }) => listTaxonsAdmin(getDb(), data.kind));

export const saveTaxonFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ kind, taxon: taxonInputSchema }))
  .handler(({ data }) =>
    (data.kind === "categories" ? saveCategory : saveAgeGroup)(getDb(), data.taxon),
  );

export const reorderTaxonsFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ kind, ids: ids.shape.ids }))
  .handler(async ({ data }) => {
    await reorderTaxons(getDb(), data.kind, data.ids);
    return { ok: true };
  });

export const deleteTaxonFn = createServerFn({ method: "POST" })
  .middleware([adminMiddleware])
  .inputValidator(z.object({ kind, id: z.number().int().positive() }))
  .handler(({ data }) =>
    (data.kind === "categories" ? deleteCategory : deleteAgeGroup)(getDb(), data.id),
  );
