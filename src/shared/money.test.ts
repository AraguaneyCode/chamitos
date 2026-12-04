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

import { centsToInput, parseMoneyInput } from "./money";

describe("parseMoneyInput", () => {
  it.each([
    ["3,50", 350],
    ["3.50", 350],
    ["$12", 1200],
    ["1.250,00", 125000],
    ["1,250.00", 125000],
    [" 0 ", 0],
    ["48,5", 4850],
    ["1.250", 125000],
  ])("%s → %i", (s, c) => expect(parseMoneyInput(s)).toBe(c));
  it("empty → null (a convenir)", () => expect(parseMoneyInput("")).toBeNull());
  it.each(["abc", "-3", "1,2,3,4.5.6", "12,34,56"])("rejects %s", (s) =>
    expect(parseMoneyInput(s)).toBeUndefined(),
  );
});

describe("centsToInput", () => {
  it("formats for editing", () => {
    expect(centsToInput(350)).toBe("3,50");
    expect(centsToInput(null)).toBe("");
  });
});
