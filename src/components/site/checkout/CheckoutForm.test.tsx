import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import type { PublicDeliveryMethod, PublicPaymentMethod } from "@/shared/types";
import { CheckoutForm } from "./CheckoutForm";

const delivery: PublicDeliveryMethod[] = [
  {
    id: 1,
    name: "Retiro en tienda",
    description: "",
    costCents: 0,
    asksLocation: false,
    asksAddress: false,
    asksIdNumber: false,
    asksAgencyOffice: false,
  },
  {
    id: 2,
    name: "Envío nacional",
    description: "",
    costCents: null,
    asksLocation: true,
    asksAddress: false,
    asksIdNumber: true,
    asksAgencyOffice: true,
  },
];
const payment: PublicPaymentMethod[] = [{ id: 7, name: "Pago Móvil", instructions: "" }];
const lines = [{ productId: 3, size: "1-2A", qty: 1 }];

function setup(result: unknown) {
  const submit = vi.fn().mockResolvedValue(result);
  const onDone = vi.fn();
  const onLinesChanged = vi.fn();
  render(
    <CheckoutForm
      deliveryMethods={delivery}
      paymentMethods={payment}
      lines={lines}
      submit={submit}
      onDone={onDone}
      onLinesChanged={onLinesChanged}
    />,
  );
  fireEvent.change(screen.getByLabelText(/Nombre y apellido/), {
    target: { value: "María Pérez" },
  });
  fireEvent.change(screen.getByLabelText(/Teléfono/), { target: { value: "0414-1234567" } });
  return {
    submit,
    onDone,
    onLinesChanged,
    send: () => fireEvent.click(screen.getByRole("button", { name: /Enviar pedido por WhatsApp/ })),
  };
}

describe("CheckoutForm", () => {
  it("submits the order with the first methods selected and calls onDone", async () => {
    const ok = {
      ok: true,
      number: 1001,
      token: "a".repeat(32),
      whatsappUrl: "https://wa.me/58?text=x",
    };
    const { submit, onDone, send } = setup(ok);
    send();
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(ok));
    expect(submit).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "María Pérez",
        phone: "0414-1234567",
        deliveryMethodId: 1,
        paymentMethodId: 7,
        lines,
      }),
    );
  });

  it("blocks submit with invalid phone without calling the server", async () => {
    const { submit, send } = setup({ ok: true });
    fireEvent.change(screen.getByLabelText(/Teléfono/), { target: { value: "123" } });
    send();
    expect(await screen.findByText(/teléfono válido/)).toBeInTheDocument();
    expect(submit).not.toHaveBeenCalled();
  });

  it("shows the store-not-configured message", async () => {
    const { send } = setup({ ok: false, code: "STORE_NOT_CONFIGURED" });
    send();
    expect(
      await screen.findByText(/La tienda aún no tiene WhatsApp configurado/),
    ).toBeInTheDocument();
  });

  it("reports changed lines", async () => {
    const problems = [{ productId: 3, size: "1-2A", reason: "sold_out" }];
    const { send, onLinesChanged } = setup({ ok: false, code: "LINES_CHANGED", lines: problems });
    send();
    expect(await screen.findByText(/Algunos productos o precios cambiaron/)).toBeInTheDocument();
    expect(onLinesChanged).toHaveBeenCalledWith(problems);
  });

  it("marks fields the server says are missing", async () => {
    const { send } = setup({ ok: false, code: "INVALID", fields: ["agencyOffice"] });
    fireEvent.click(screen.getByLabelText(/Envío nacional/));
    send();
    await waitFor(() =>
      expect(screen.getByLabelText(/Oficina de la agencia/)).toHaveAttribute(
        "aria-invalid",
        "true",
      ),
    );
  });
});
