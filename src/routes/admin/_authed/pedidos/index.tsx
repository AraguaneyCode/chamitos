import { createFileRoute } from "@tanstack/react-router";
import { ShoppingBag } from "lucide-react";

export const Route = createFileRoute("/admin/_authed/pedidos/")({
  component: () => (
    <div className="hidden h-full min-h-80 flex-col items-center justify-center gap-2 rounded-xl text-a-secondary lg:flex">
      <ShoppingBag className="h-10 w-10" strokeWidth={1.25} />
      <p className="text-[15px]">Selecciona un pedido para ver el detalle</p>
    </div>
  ),
});
