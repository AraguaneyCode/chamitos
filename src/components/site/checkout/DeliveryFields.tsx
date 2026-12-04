import type { CheckoutField } from "@/shared/checkout";
import type { PublicDeliveryMethod } from "@/shared/types";
import { Field } from "./fields";

const LABELS: Record<CheckoutField, string> = {
  state: "Estado",
  city: "Ciudad",
  address: "Dirección",
  reference: "Punto de referencia",
  idNumber: "Cédula",
  agencyOffice: "Oficina de la agencia",
};
const PLACEHOLDERS: Partial<Record<CheckoutField, string>> = {
  address: "Urbanización, calle, casa o edificio",
  reference: "Frente a la panadería…",
  idNumber: "V-12345678",
  agencyOffice: "MRW Av. Bolívar, Valencia",
};
const ERROR = "Este dato es necesario para la entrega";

export type DeliveryValues = Partial<Record<CheckoutField, string>>;

/** The extra fields a delivery method asks for (spec §7 checkout step 3). */
export function DeliveryFields({
  method,
  values,
  errors,
  onChange,
}: {
  method: PublicDeliveryMethod;
  values: DeliveryValues;
  errors: CheckoutField[];
  onChange: (field: CheckoutField, value: string) => void;
}) {
  const fields: { name: CheckoutField; required: boolean; wide?: boolean }[] = [];
  if (method.asksLocation)
    fields.push({ name: "state", required: true }, { name: "city", required: true });
  if (method.asksAddress)
    fields.push(
      { name: "address", required: true, wide: true },
      { name: "reference", required: false, wide: true },
    );
  if (method.asksIdNumber) fields.push({ name: "idNumber", required: true });
  if (method.asksAgencyOffice) fields.push({ name: "agencyOffice", required: true, wide: true });
  if (!fields.length) return null;
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {fields.map((f) => (
        <Field
          key={f.name}
          name={f.name}
          label={LABELS[f.name]}
          required={f.required}
          placeholder={PLACEHOLDERS[f.name]}
          value={values[f.name] ?? ""}
          onChange={(e) => onChange(f.name, e.target.value)}
          error={errors.includes(f.name) ? ERROR : undefined}
          className={f.wide ? "sm:col-span-2" : ""}
        />
      ))}
    </div>
  );
}
