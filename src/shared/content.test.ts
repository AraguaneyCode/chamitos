import { describe, expect, it } from "vitest";

import { CONTENT_KEYS, contentSchemas, defaultContent } from "./content";

describe("content", () => {
  it("has the spec's keys", () =>
    expect([...CONTENT_KEYS].sort()).toEqual(
      [
        "home.hero",
        "home.intro",
        "home.ages_section",
        "home.categories_section",
        "home.offer",
        "home.featured",
        "home.brands",
        "home.trust_badges",
        "home.newsletter",
        "home.instagram",
        "footer",
        "seo",
        "shop.header",
        "cart.header",
        "order_confirmation",
      ].sort(),
    ));
  it.each([...CONTENT_KEYS])("default %s parses", (key) =>
    expect(contentSchemas[key].safeParse(defaultContent[key]).success).toBe(true),
  );
  it("rejects a hero without title", () =>
    expect(
      contentSchemas["home.hero"].safeParse({ ...defaultContent["home.hero"], title: "" }).success,
    ).toBe(false));
});
