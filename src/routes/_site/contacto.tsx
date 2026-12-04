import { createFileRoute } from "@tanstack/react-router";
import { Instagram, Mail, MapPin, MessageCircle, Phone } from "lucide-react";

import { pageMeta, shellQuery, useSiteShell } from "@/lib/site";
import { waLink } from "@/shared/whatsapp";

export const Route = createFileRoute("/_site/contacto")({
  loader: ({ context }) => context.queryClient.ensureQueryData(shellQuery),
  head: ({ loaderData }) => ({
    meta: loaderData
      ? pageMeta(
          `Contacto — ${loaderData.settings.storeName}`,
          `Escríbele a ${loaderData.settings.storeName} por WhatsApp.`,
        )
      : [],
  }),
  component: Contact,
});

function Contact() {
  const { settings } = useSiteShell();
  const rows = [
    settings.contactPhone && {
      icon: Phone,
      text: settings.contactPhone,
      href: `tel:${settings.contactPhone.replace(/\s/g, "")}`,
    },
    settings.contactEmail && {
      icon: Mail,
      text: settings.contactEmail,
      href: `mailto:${settings.contactEmail}`,
    },
    settings.address && { icon: MapPin, text: settings.address },
    settings.instagramUrl && {
      icon: Instagram,
      text: settings.instagramHandle || "Instagram",
      href: settings.instagramUrl,
    },
  ].filter(Boolean) as { icon: typeof Phone; text: string; href?: string }[];
  return (
    <div className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-center text-4xl font-semibold">Escríbenos 👋</h1>
      <p className="mt-2 text-center text-muted-foreground">
        ¿Dudas sobre tallas, pedidos o envíos? Te respondemos por WhatsApp.
      </p>
      <div className="mt-10 space-y-6 rounded-3xl bg-sky-soft p-8 text-center">
        {settings.whatsappNumber && (
          <a
            href={waLink(settings.whatsappNumber, `¡Hola ${settings.storeName}! 👋`)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-8 py-3 font-bold text-primary-foreground hover:scale-105"
          >
            <MessageCircle className="h-5 w-5" /> Escríbenos por WhatsApp
          </a>
        )}
        {rows.length > 0 && (
          <ul className="mx-auto max-w-sm space-y-3 text-left">
            {rows.map((r) => (
              <li key={r.text} className="flex items-center gap-3">
                <r.icon className="h-5 w-5 shrink-0 text-sky" />
                {r.href ? (
                  <a href={r.href} className="hover:text-primary">
                    {r.text}
                  </a>
                ) : (
                  <span>{r.text}</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
