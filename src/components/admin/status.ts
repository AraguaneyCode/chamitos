import type { OrderStatus } from "@/shared/types";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  nuevo: "Nuevo",
  confirmado: "Confirmado",
  pagado: "Pagado",
  enviado: "Enviado",
  entregado: "Entregado",
  cancelado: "Cancelado",
};

/** Text color token + tinted background for each status. Color always comes with the label. */
export const STATUS_TONE: Record<OrderStatus, string> = {
  nuevo: "text-a-blue bg-a-blue/12",
  confirmado: "text-a-purple bg-a-purple/12",
  pagado: "text-a-green bg-a-green/12",
  enviado: "text-a-orange bg-a-orange/12",
  entregado: "text-a-secondary bg-a-fill",
  cancelado: "text-a-red bg-a-red/12",
};
