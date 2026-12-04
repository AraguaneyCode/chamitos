import { z } from "zod";

import { normalizeVePhone } from "./phone";

export type DeliveryFlags = {
  asksLocation: boolean;
  asksAddress: boolean;
  asksIdNumber: boolean;
  asksAgencyOffice: boolean;
};

export type CheckoutField =
  "state" | "city" | "address" | "reference" | "idNumber" | "agencyOffice";

/** Fields a delivery method requires. `reference` is always optional. */
export function requiredFieldsFor(f: DeliveryFlags): CheckoutField[] {
  const out: CheckoutField[] = [];
  if (f.asksLocation) out.push("state", "city");
  if (f.asksAddress) out.push("address");
  if (f.asksIdNumber) out.push("idNumber");
  if (f.asksAgencyOffice) out.push("agencyOffice");
  return out;
}

const optionalText = (max: number) => z.string().trim().max(max).optional();

export const checkoutSchema = z.object({
  name: z.string().trim().min(2, "Escribe tu nombre").max(160),
  phone: z
    .string()
    .trim()
    .max(40, "El teléfono es demasiado largo; escribe solo el número")
    .refine(
      (v) => normalizeVePhone(v) !== null,
      "Escribe un teléfono válido, por ejemplo 0414-1234567",
    ),
  deliveryMethodId: z.number().int().positive(),
  paymentMethodId: z.number().int().positive(),
  state: optionalText(80),
  city: optionalText(80),
  address: optionalText(300),
  reference: optionalText(300),
  idNumber: optionalText(20),
  agencyOffice: optionalText(200),
  note: optionalText(1000),
  /** Delivery cost the customer saw (null = "a convenir"); a mismatch is reported. */
  expectedShippingCents: z.number().int().min(0).nullable().optional(),
  /** Honeypot: real customers never fill this. */
  website: z.string().optional(),
  lines: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        size: z.string().min(1).max(40),
        qty: z.number().int().min(1).max(20),
        /** Price the customer saw; a mismatch is reported instead of silently charged. */
        unitPriceCents: z.number().int().min(0).optional(),
      }),
    )
    .min(1)
    .max(50),
});

export type CheckoutInput = z.infer<typeof checkoutSchema>;
