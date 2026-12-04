import { describe, expect, it } from "vitest";

import { formatMoney } from "./money";

describe("formatMoney", () => {
  it.each([
    [7200, "$72,00"],
    [125000, "$1.250,00"],
    [0, "$0,00"],
    [5, "$0,05"],
    [123456789, "$1.234.567,89"],
  ])("%i → %s", (cents, out) => expect(formatMoney(cents)).toBe(out));
});
