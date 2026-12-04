import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { MessageCircle } from "lucide-react";

import { orderQuery, shellQuery, useSiteShell, waSessionKey } from "@/lib/site";
import { formatMoney } from "@/shared/money";
import { waLink } from "@/shared/whatsapp";

export const Route = createFileRoute("/_site/pedido/$token")({
  loader: async ({ context, params }) => {
    const [order] = await Promise.all([
      context.queryClient.ensureQueryData(orderQuery(params.token)),
      context.queryClient.ensureQueryData(shellQuery),
    ]);
    if (!order) throw notFound();
  },
  head: () => ({ meta: [{ title: "Pedido recibido" }, { name: "robots", content: "noindex" }] }),
  notFoundComponent: () => (
    <div className="mx-auto max-w-md py-24 text-center">
      <h1 className="text-3xl font-semibold">No encontramos este pedido</h1>
      <Link to="/" className="mt-4 inline-block font-bold text-primary">
        Ir al inicio
      </Link>
    </div>
  ),
  component: Confirmation,
});

function Confirmation() {
  const { token } = Route.useParams();
  const { data: order } = useSuspenseQuery(orderQuery(token));
  const { settings, content } = useSiteShell();
  const [stored, setStored] = useState<string | null>(null);
  useEffect(() => {
    try {
      setStored(sessionStorage.getItem(waSessionKey(token)));
    } catch {
      /* ignore */
    }
  }, [token]);
  if (!order) return null;
  const copy = content.order_confirmation;
  const fallback = settings.whatsappNumber
    ? waLink(settings.whatsappNumber, `Hola, les escribo por mi pedido #${order.number}`)
    : null;
  const href = stored ?? fallback;

  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <div className="text-center">
        <p className="font-semibold text-primary">Pedido #{order.number}</p>
        <h1 className="mt-1 text-4xl font-semibold">{copy.title}</h1>
        {copy.body && <p className="mt-3 text-muted-foreground">{copy.body}</p>}
        {href && (
          <a
            href={href}
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3 font-bold text-primary-foreground hover:scale-105"
          >
            <MessageCircle className="h-5 w-5" /> Abrir WhatsApp de nuevo
          </a>
        )}
      </div>
      <div className="mt-10 rounded-3xl bg-sky-soft p-6">
        <ul className="space-y-2 text-sm">
          {order.items.map((i, idx) => (
            <li key={idx} className="flex justify-between gap-2">
              <span>
                {i.qty}× {i.name} ({i.size})
              </span>
              <span>{formatMoney(i.lineTotalCents)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 space-y-1 border-t border-border pt-3 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{formatMoney(order.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between gap-4">
            <dt>Envío ({order.deliveryName})</dt>
            <dd className="shrink-0">
              {order.shippingCents === null ? "a convenir" : formatMoney(order.shippingCents)}
            </dd>
          </div>
          <div className="flex justify-between text-base font-bold">
            <dt>Total</dt>
            <dd>{formatMoney(order.totalCents)}</dd>
          </div>
        </dl>
        <div className="mt-6 rounded-2xl bg-card p-4">
          <p className="font-semibold">Pago: {order.paymentName}</p>
          {order.paymentInstructions && (
            <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">
              {order.paymentInstructions}
            </p>
          )}
        </div>
      </div>
      <div className="mt-8 text-center">
        <Link to="/tienda" className="font-bold text-primary">
          Seguir comprando
        </Link>
      </div>
    </div>
  );
}
