import { describe, expect, it } from "vitest";

import { checkoutSchema, requiredFieldsFor } from "./checkout";

const none = {
  asksLocation: false,
  asksAddress: false,
  asksIdNumber: false,
  asksAgencyOffice: false,
};

describe("requiredFieldsFor", () => {
  it("pickup asks nothing", () => expect(requiredFieldsFor(none)).toEqual([]));
  it("local delivery asks location and address", () =>
    expect(requiredFieldsFor({ ...none, asksLocation: true, asksAddress: true })).toEqual([
      "state",
      "city",
      "address",
    ]));
  it("agency shipping asks location, cédula and office", () =>
    expect(
      requiredFieldsFor({
        ...none,
        asksLocation: true,
        asksIdNumber: true,
        asksAgencyOffice: true,
      }),
    ).toEqual(["state", "city", "idNumber", "agencyOffice"]));
});

describe("checkoutSchema", () => {
  const base = {
    name: "María Pérez",
    phone: "0414-1234567",
    deliveryMethodId: 1,
    paymentMethodId: 2,
    lines: [{ productId: 3, size: "1-2A", qty: 2 }],
  };
  it("accepts a minimal order", () => expect(checkoutSchema.safeParse(base).success).toBe(true));
  it("rejects empty cart", () =>
    expect(checkoutSchema.safeParse({ ...base, lines: [] }).success).toBe(false));
  it("rejects qty over 20", () =>
    expect(
      checkoutSchema.safeParse({ ...base, lines: [{ productId: 3, size: "M", qty: 21 }] }).success,
    ).toBe(false));
  it("rejects invalid phone", () =>
    expect(checkoutSchema.safeParse({ ...base, phone: "123" }).success).toBe(false));
  it("rejects a phone longer than the column (40)", () =>
    expect(
      checkoutSchema.safeParse({ ...base, phone: "0414-1234567 WhatsApp de mi esposo Juan Carlos" })
        .success,
    ).toBe(false));
});
