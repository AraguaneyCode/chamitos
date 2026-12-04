import { describe, expect, it } from "vitest";

import { normalizeVePhone } from "./phone";

describe("normalizeVePhone", () => {
  it.each(["0414-123 4567", "04141234567", "+58 414 1234567", "414 1234567", "58 (414) 123-45-67"])(
    "%s → 584141234567",
    (input) => expect(normalizeVePhone(input)).toBe("584141234567"),
  );
  it("accepts landlines (0212)", () =>
    expect(normalizeVePhone("0212-555 1234")).toBe("582125551234"));
  it.each(["12345", "hola", "", "0414-123", "+1 305 555 1234"])("rejects %s", (input) =>
    expect(normalizeVePhone(input)).toBeNull(),
  );
});
