import { describe, expect, it } from "vitest";

import { slugify } from "./slug";

describe("slugify", () => {
  it.each([
    ["Suéter menta", "sueter-menta"],
    ["  Niños & Niñas 2-3 años!! ", "ninos-ninas-2-3-anos"],
    ["Body 🧸 de algodón", "body-de-algodon"],
    ["", "item"],
  ])("%s → %s", (a, b) => expect(slugify(a)).toBe(b));
});
