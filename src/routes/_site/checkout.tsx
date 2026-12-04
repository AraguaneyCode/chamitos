import { useQueryClient } from "@tanstack/react-query";
import { createFileRoute, Link, useRouter } from "@tanstack/react-router";

import { CheckoutForm } from "@/components/site/checkout/CheckoutForm";
import { useCartView } from "@/lib/cart-view";
import { pageMeta, shellQuery, useSiteShell, waSessionKey } from "@/lib/site";
import { submitOrder } from "@/server/fns/checkout";
import { formatMoney } from "@/shared/money";

export const Route = createFileRoute("/_site/checkout")({
  loader: ({ context }) => context.queryClient.ensureQueryData(shellQuery),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? pageMeta(
          `Finalizar pedido — ${loaderData.settings.storeName}`,
          "Envía tu pedido por WhatsApp.",
        )
      : [],
  }),
  component: Checkout,
});

function Checkout() {
  const { deliveryMethods, paymentMethods } = useSiteShell();
  const { cart, lines, validLines, subtotalCents, hasProblems, refetch } = useCartView();
  const router = useRouter();
  const queryClient = useQueryClient();

  if (cart.lines.length === 0)
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-4xl font-semibold">Tu carrito está vacío</h1>
        <Link
          to="/tienda"
          className="mt-6 inline-block rounded-full bg-primary px-7 py-3 font-bold text-primary-foreground"
        >
          Ir a la tienda
        </Link>
      </div>
    );

  return (
    <div className="mx-auto grid max-w-5xl gap-10 px-4 py-12 md:grid-cols-[1fr_320px]">
      <div>
        <h1 className="mb-8 text-4xl font-semibold">Finalizar pedido</h1>
        {hasProblems && (
          <p
            role="alert"
            className="mb-6 rounded-2xl bg-destructive/10 p-4 font-semibold text-destructive"
          >
            Algunos productos de tu carrito ya no están disponibles.{" "}
            <Link to="/carrito" className="underline">
              Revisa tu carrito
            </Link>
            .
          </p>
        )}
        <CheckoutForm
          deliveryMethods={deliveryMethods}
          paymentMethods={paymentMethods}
          lines={hasProblems ? [] : validLines}
          submit={(input) => submitOrder({ data: input })}
          onLinesChanged={() => {
            void refetch();
            void queryClient.invalidateQueries({ queryKey: shellQuery.queryKey });
          }}
          onDone={async (r) => {
            try {
              sessionStorage.setItem(waSessionKey(r.token), r.whatsappUrl);
            } catch {
              /* private mode: confirmation page falls back to a generic message link */
            }
            cart.clear();
            // Replace history so Back from WhatsApp lands on the confirmation, not the empty form.
            await router.navigate({
              to: "/pedido/$token",
              params: { token: r.token },
              replace: true,
            });
            window.location.href = r.whatsappUrl;
          }}
        />
      </div>
      <aside className="h-fit rounded-3xl bg-sky-soft p-6">
        <h2 className="text-xl font-semibold">Tu pedido</h2>
        <ul className="mt-4 space-y-2 text-sm">
          {lines
            .filter((l) => l.product && !l.problem)
            .map((l) => (
              <li key={l.productId + l.size} className="flex justify-between gap-2">
                <span className="truncate">
                  {l.qty}× {l.product!.name} ({l.size})
                </span>
                <span>{formatMoney(l.lineTotalCents)}</span>
              </li>
            ))}
        </ul>
        <p className="mt-4 flex justify-between border-t border-border pt-3 font-bold">
          <span>Subtotal</span>
          <span>{formatMoney(subtotalCents)}</span>
        </p>
        <p className="mt-1 text-sm text-muted-foreground">El envío se confirma por WhatsApp.</p>
      </aside>
    </div>
  );
}
