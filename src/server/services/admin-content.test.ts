import { beforeEach, describe, expect, it } from "vitest";

import type { Db } from "../db/client.server";
import { seededDb } from "../test/store";
import {
  deletePage,
  deleteReview,
  getContent,
  listPages,
  listReviews,
  reorderReviews,
  savePage,
  saveContent,
  saveReview,
} from "./admin-content.server";
import { getSiteShell } from "./catalog.server";

let db: Db;
beforeEach(async () => {
  db = await seededDb();
});

describe("content", () => {
  it("saveContent rejects value not matching schema", async () => {
    await expect(saveContent(db, "home.hero", { title: "" })).rejects.toThrow();
  });
  it("saveContent round-trips home.hero and the shell sees it", async () => {
    const hero = await getContent(db, "home.hero");
    await saveContent(db, "home.hero", { ...hero, title: "Nueva colección", visible: false });
    expect((await getContent(db, "home.hero")).title).toBe("Nueva colección");
    expect((await getSiteShell(db)).content["home.hero"].visible).toBe(false);
  });
});

describe("pages", () => {
  it("cannot delete nosotros page", async () => {
    expect(await deletePage(db, "nosotros")).toEqual({ ok: false, code: "PROTECTED" });
    expect(await deletePage(db, "envios")).toEqual({ ok: true });
    expect((await listPages(db)).map((p) => p.slug)).not.toContain("envios");
  });
  it("page slug unique; new page gets slug from title", async () => {
    const p = await savePage(db, {
      title: "Guía de tallas",
      body: "x",
      visible: true,
      imageUrl: null,
      seoTitle: null,
      seoDescription: null,
    });
    expect(p.slug).toBe("guia-de-tallas-2");
    await expect(
      savePage(db, {
        id: p.id,
        slug: "envios",
        title: "X",
        body: "",
        visible: true,
        imageUrl: null,
        seoTitle: null,
        seoDescription: null,
      }),
    ).rejects.toThrow("SLUG_TAKEN");
  });
  it("the nosotros slug cannot be changed", async () => {
    const about = (await listPages(db)).find((p) => p.slug === "nosotros")!;
    const saved = await savePage(db, { ...about, slug: "quienes-somos", title: "Quiénes somos" });
    expect(saved.slug).toBe("nosotros");
  });
});

describe("reviews", () => {
  it("creates, reorders, hides and deletes", async () => {
    const r = await saveReview(db, {
      quote: "¡Me encantó!",
      author: "Ana",
      role: "",
      active: true,
    });
    let list = await listReviews(db);
    expect(list.at(-1)!.id).toBe(r.id);
    await reorderReviews(db, list.map((x) => x.id).reverse());
    list = await listReviews(db);
    expect(list[0]!.id).toBe(r.id);
    await saveReview(db, { ...r, active: false });
    expect((await getSiteShell(db)).reviews.some((x) => x.id === r.id)).toBe(false);
    await deleteReview(db, r.id);
    expect((await listReviews(db)).some((x) => x.id === r.id)).toBe(false);
  });
});
