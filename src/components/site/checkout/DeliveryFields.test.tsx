import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { PublicDeliveryMethod } from "@/shared/types";
import { DeliveryFields } from "./DeliveryFields";

const method = (over: Partial<PublicDeliveryMethod>): PublicDeliveryMethod => ({
  id: 1,
  name: "X",
  description: "",
  costCents: null,
  asksLocation: false,
  asksAddress: false,
  asksIdNumber: false,
  asksAgencyOffice: false,
  ...over,
});

const labels = () => screen.queryAllByRole("textbox").map((el) => el.getAttribute("name"));

describe("DeliveryFields", () => {
  it("pickup shows no fields", () => {
    render(<DeliveryFields method={method({})} values={{}} errors={[]} onChange={() => {}} />);
    expect(labels()).toEqual([]);
  });
  it("local delivery shows state, city, address and optional reference", () => {
    render(
      <DeliveryFields
        method={method({ asksLocation: true, asksAddress: true })}
        values={{}}
        errors={[]}
        onChange={() => {}}
      />,
    );
    expect(labels()).toEqual(["state", "city", "address", "reference"]);
    expect(screen.getByLabelText(/Punto de referencia/)).not.toBeRequired();
    expect(screen.getByLabelText(/Dirección/)).toBeRequired();
  });
  it("agency shipping shows location, cédula and office, with error marking", () => {
    render(
      <DeliveryFields
        method={method({ asksLocation: true, asksIdNumber: true, asksAgencyOffice: true })}
        values={{}}
        errors={["idNumber"]}
        onChange={() => {}}
      />,
    );
    expect(labels()).toEqual(["state", "city", "idNumber", "agencyOffice"]);
    expect(screen.getByLabelText(/Cédula/)).toHaveAttribute("aria-invalid", "true");
  });
});
