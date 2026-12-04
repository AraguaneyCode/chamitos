import { describe, expect, it } from "vitest";

import { occurrenceIds } from "./ids";

describe("occurrenceIds", () => {
  it("makes repeated values unique and keeps the first occurrence plain", () => {
    expect(occurrenceIds(["a", "b", "a", "a"])).toEqual(["a", "b", "a#2", "a#3"]);
  });
});
