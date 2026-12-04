import { describe, expect, it } from "vitest";

import { buildOrderMessage, waLink, type OrderForMessage } from "./whatsapp";

const order: OrderForMessage = {
  number: 1042,
  storeName: "Kidloo",
  intro: "",
  items: [
    { name: "Suéter de punto menta", size: "1-2A", qty: 2, lineTotalCents: 7200 },
    { name: "Body de algodón", size: "0-6M", qty: 1, lineTotalCents: 1800 },
  ],
  subtotalCents: 9000,
  shippingCents: null,
  totalCents: 9000,
  customer: {
    name: "María Pérez",
    phone: "0414-1234567",
    state: "Carabobo",
    city: "Valencia",
    agencyOffice: "MRW Av. Bolívar",
    idNumber: "12345678",
  },
  deliveryName: "MRW",
  paymentName: "Pago Móvil",
  paymentInstructions: "",
};

describe("buildOrderMessage", () => {
  it("matches the spec example", () => {
    expect(buildOrderMessage(order)).toBe(
      [
        "🧸 Nuevo pedido #1042 — Kidloo",
        "2× Suéter de punto menta (1-2A) — $72,00",
        "1× Body de algodón (0-6M) — $18,00",
        "Subtotal: $90,00 · Envío: a convenir",
        "Total: $90,00",
        "Nombre: María Pérez · 0414-1234567",
        "Entrega: MRW — Carabobo, Valencia · Oficina: MRW Av. Bolívar · C.I. 12345678",
        "Pago: Pago Móvil",
      ].join("\n"),
    );
  });

  it("shows shipping amount, address, intro, instructions and note when present", () => {
    const msg = buildOrderMessage({
      ...order,
      intro: "¡Hola! Quiero hacer este pedido:",
      shippingCents: 300,
      totalCents: 9300,
      customer: {
        name: "Ana",
        phone: "04121234567",
        state: "Lara",
        city: "Barquisimeto",
        address: "Calle 5",
        reference: "frente a la panadería",
      },
      deliveryName: "Delivery local",
      paymentInstructions: "Banco X · 0414-0000000 · V-1",
      note: "Envolver para regalo",
    });
    expect(msg.split("\n")).toEqual([
      "🧸 Nuevo pedido #1042 — Kidloo",
      "¡Hola! Quiero hacer este pedido:",
      "2× Suéter de punto menta (1-2A) — $72,00",
      "1× Body de algodón (0-6M) — $18,00",
      "Subtotal: $90,00 · Envío: $3,00",
      "Total: $93,00",
      "Nombre: Ana · 04121234567",
      "Entrega: Delivery local — Lara, Barquisimeto · Dirección: Calle 5 (frente a la panadería)",
      "Pago: Pago Móvil",
      "Banco X · 0414-0000000 · V-1",
      "Nota: Envolver para regalo",
    ]);
  });

  it("pickup has no location suffix", () => {
    const msg = buildOrderMessage({
      ...order,
      shippingCents: 0,
      customer: { name: "Ana", phone: "1" },
      deliveryName: "Retiro en tienda",
    });
    expect(msg).toContain("Entrega: Retiro en tienda\n");
    expect(msg).toContain("Envío: $0,00");
  });
});

describe("waLink", () => {
  it("round-trips special characters", () => {
    const text = buildOrderMessage({
      ...order,
      items: [{ name: "Body & Co #1? ñ 🧸", size: "M", qty: 1, lineTotalCents: 100 }],
      note: "línea 1\nlínea 2 & más?",
    });
    const url = new URL(waLink("584141234567", text));
    expect(url.origin + url.pathname).toBe("https://wa.me/584141234567");
    expect(url.searchParams.get("text")).toBe(text);
  });
});
