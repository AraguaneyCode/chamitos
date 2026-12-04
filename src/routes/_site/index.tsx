import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Heart,
  RotateCcw,
  ShieldCheck,
  Star,
  Truck,
} from "lucide-react";

import { CloudEdge, SectionTitle, Sun } from "@/components/site/Decor";
import { InstagramBlock } from "@/components/site/InstagramBlock";
import { SmartLink } from "@/components/site/Layout";
import { ProductCard } from "@/components/site/ProductCard";
import { pageMeta, productsQuery, shellQuery, useSiteShell } from "@/lib/site";
import { subscribe } from "@/server/fns/checkout";
import type { TRUST_ICONS } from "@/shared/content";

export const Route = createFileRoute("/_site/")({
  loader: async ({ context }) => {
    await context.queryClient.ensureQueryData(productsQuery({ featured: true }));
    return context.queryClient.ensureQueryData(shellQuery);
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? pageMeta(loaderData.content.seo.title, loaderData.content.seo.description)
      : [],
  }),
  component: Index,
});

const trustIcon: Record<(typeof TRUST_ICONS)[number], typeof Truck> = {
  truck: Truck,
  shield: ShieldCheck,
  return: RotateCcw,
  support: Headphones,
  heart: Heart,
  star: Star,
};
const ageBg = ["bg-sunny/40", "bg-secondary", "bg-primary/20", "bg-peach/50"];
const tabs = [
  { id: "all", label: "Todos" },
  { id: "new", label: "Nuevos" },
  { id: "sale", label: "Ofertas" },
] as const;

function Index() {
  const { content, ageGroups, categories, reviews, settings } = useSiteShell();
  const [tab, setTab] = useState<(typeof tabs)[number]["id"]>("all");
  const featured = useQuery(productsQuery(tab === "all" ? { featured: true } : { tab }));
  const hero = content["home.hero"];
  const intro = content["home.intro"];
  const offer = content["home.offer"];

  return (
    <>
      {hero.visible && (
        <section className="relative overflow-hidden bg-sky text-primary-foreground">
          <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pt-14 md:grid-cols-2 md:pt-20">
            <div className="pb-10 md:pb-24">
              {hero.eyebrow && (
                <p className="mb-3 inline-block rounded-full bg-background/20 px-4 py-1 text-sm font-semibold">
                  {hero.eyebrow}
                </p>
              )}
              <h1 className="text-5xl font-bold leading-tight md:text-6xl">{hero.title}</h1>
              {hero.subtitle && <p className="mt-4 max-w-md text-lg opacity-90">{hero.subtitle}</p>}
              <div className="mt-8 flex flex-wrap gap-3">
                <SmartLink
                  href={hero.primaryCta.href}
                  className="rounded-full bg-primary px-7 py-3 font-bold shadow-lg transition hover:scale-105"
                >
                  {hero.primaryCta.label}
                </SmartLink>
                <SmartLink
                  href={hero.secondaryCta.href}
                  className="rounded-full bg-background/20 px-7 py-3 font-bold hover:bg-background/30"
                >
                  {hero.secondaryCta.label}
                </SmartLink>
              </div>
            </div>
            {hero.image.url && (
              <div className="relative mx-auto w-full max-w-md">
                <div className="absolute inset-6 rounded-full bg-peach" />
                <img
                  src={hero.image.url}
                  alt=""
                  fetchPriority="high"
                  className="relative aspect-square w-full rounded-full object-cover p-6"
                />
                <Sun className="absolute -right-2 top-4 h-16 w-16" />
              </div>
            )}
          </div>
          <CloudEdge className="text-background" />
        </section>
      )}

      {intro.visible && (
        <section className="mx-auto max-w-4xl px-4 py-20 text-center">
          <SectionTitle title={intro.title} />
          <p className="-mt-4 text-lg leading-relaxed text-muted-foreground">{intro.body}</p>
        </section>
      )}

      {content["home.ages_section"].visible && ageGroups.length > 0 && (
        <section className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-4 md:grid-cols-4">
          {ageGroups.map((a, i) => (
            <Link key={a.id} to="/tienda" search={{ age: a.slug }} className="group text-center">
              <div className={`overflow-hidden rounded-3xl ${ageBg[i % ageBg.length]}`}>
                {a.imageUrl ? (
                  <img
                    src={a.imageUrl}
                    alt={a.name}
                    loading="lazy"
                    className="aspect-[3/4] w-full object-cover transition group-hover:scale-105"
                  />
                ) : (
                  <div className="aspect-[3/4] w-full" />
                )}
              </div>
              <h3 className="mt-3 text-lg font-semibold">{a.name}</h3>
              <p className="text-sm text-muted-foreground">
                {a.productCount} {a.productCount === 1 ? "producto" : "productos"}
              </p>
            </Link>
          ))}
        </section>
      )}

      {content["home.categories_section"].visible && categories.length > 0 && (
        <section className="mx-auto max-w-5xl px-4 py-24">
          <SectionTitle
            title={content["home.categories_section"].title}
            sub={content["home.categories_section"].subtitle}
          />
          <div className="flex flex-wrap justify-center gap-3">
            {categories.map((c) => (
              <Link
                key={c.id}
                to="/tienda"
                search={{ category: c.slug }}
                className="rounded-full border-2 border-border bg-card px-6 py-2.5 font-semibold transition hover:border-primary hover:bg-primary hover:text-primary-foreground"
              >
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      {offer.visible && (
        <section className="text-sky-soft">
          <CloudEdge />
          <div className="bg-sky-soft text-foreground">
            <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 md:grid-cols-2">
              {offer.image.url && (
                <div className="relative mx-auto w-full max-w-md">
                  <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-[3rem] bg-peach" />
                  <img
                    src={offer.image.url}
                    alt=""
                    loading="lazy"
                    className="relative aspect-square w-full rounded-[3rem] object-cover"
                  />
                </div>
              )}
              <div>
                {offer.eyebrow && <p className="font-semibold text-primary">{offer.eyebrow}</p>}
                <h2 className="mt-1 text-4xl font-semibold">{offer.title}</h2>
                <ul className="mt-6 space-y-5">
                  {offer.bullets.map((b) => (
                    <li key={b.title} className="flex gap-4">
                      <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground">
                        <Check className="h-5 w-5" />
                      </span>
                      <div>
                        <h3 className="text-lg font-semibold">{b.title}</h3>
                        <p className="text-muted-foreground">{b.text}</p>
                      </div>
                    </li>
                  ))}
                </ul>
                <SmartLink
                  href={offer.cta.href}
                  className="mt-8 inline-block rounded-full bg-primary px-7 py-3 font-bold text-primary-foreground hover:scale-105"
                >
                  {offer.cta.label}
                </SmartLink>
              </div>
            </div>
          </div>
          <CloudEdge flip />
        </section>
      )}

      {content["home.featured"].visible && (
        <section className="mx-auto max-w-7xl px-4 py-24">
          <SectionTitle title={content["home.featured"].title} />
          <div className="mb-8 flex justify-center gap-2" role="tablist">
            {tabs.map((t) => (
              <button
                key={t.id}
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`rounded-full px-5 py-2 font-semibold transition ${tab === t.id ? "bg-sky text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"}`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-5 md:grid-cols-4">
            {(featured.data ?? []).slice(0, 8).map((p) => (
              <ProductCard key={p.id} p={p} />
            ))}
          </div>
          {featured.data?.length === 0 && (
            <p className="text-center text-muted-foreground">Pronto tendremos productos aquí.</p>
          )}
        </section>
      )}

      {content["home.brands"].visible && content["home.brands"].names.length > 0 && (
        <section className="bg-accent">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-around gap-6 px-4 py-10 font-display text-2xl font-bold text-accent-foreground/60">
            {content["home.brands"].names.map((b) => (
              <span key={b}>{b}</span>
            ))}
          </div>
        </section>
      )}

      {(reviews.length > 0 || content["home.trust_badges"].visible) && (
        <section className="mx-auto max-w-4xl px-4 py-24">
          {reviews.length > 0 && <Reviews reviews={reviews} />}
          {content["home.trust_badges"].visible && (
            <div className="mt-14 grid grid-cols-2 gap-6 md:grid-cols-4">
              {content["home.trust_badges"].items.map((b) => {
                const Icon = trustIcon[b.icon];
                return (
                  <div key={b.title} className="flex gap-3">
                    <Icon className="h-8 w-8 shrink-0 text-sky" />
                    <div>
                      <p className="font-semibold">{b.title}</p>
                      <p className="text-sm text-muted-foreground">{b.text}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {content["home.newsletter"].visible && <Newsletter />}

      {content["home.instagram"].visible && (
        <InstagramBlock block={content["home.instagram"]} settings={settings} />
      )}
    </>
  );
}

function Reviews({
  reviews,
}: {
  reviews: { id: number; quote: string; author: string; role: string }[];
}) {
  const [i, setI] = useState(0);
  const r = reviews[i % reviews.length]!;
  return (
    <div className="relative rounded-[3rem] bg-sky-soft px-8 py-14 text-center md:px-20">
      <p className="text-xl leading-relaxed md:text-2xl">“{r.quote}”</p>
      <p className="mt-6 font-display text-lg font-semibold">{r.author}</p>
      {r.role && <p className="text-sm text-muted-foreground">{r.role}</p>}
      {reviews.length > 1 && (
        <>
          <button
            aria-label="Reseña anterior"
            onClick={() => setI((i + reviews.length - 1) % reviews.length)}
            className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-card p-2 shadow"
          >
            <ChevronLeft />
          </button>
          <button
            aria-label="Siguiente reseña"
            onClick={() => setI((i + 1) % reviews.length)}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-card p-2 shadow"
          >
            <ChevronRight />
          </button>
        </>
      )}
    </div>
  );
}

function Newsletter() {
  const n = useSiteShell().content["home.newsletter"];
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  return (
    <section className="relative text-sky">
      <CloudEdge flip className="text-background" />
      <div className="bg-sky py-16 text-center text-primary-foreground">
        <Sun className="mx-auto h-12 w-12" />
        <h2 className="mt-2 text-4xl font-semibold">{n.title}</h2>
        {n.text && <p className="mt-2 opacity-90">{n.text}</p>}
        {state === "done" ? (
          <p className="mt-6 font-semibold">{n.successText}</p>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const email = String(new FormData(e.currentTarget).get("email") ?? "");
              setState("sending");
              try {
                const r = await subscribe({ data: { email } });
                setState(r.ok ? "done" : "error");
              } catch {
                setState("error");
              }
            }}
            className="mx-auto mt-6 flex max-w-md gap-2 rounded-full bg-background p-1.5"
          >
            <input
              required
              name="email"
              type="email"
              placeholder="Tu correo electrónico"
              aria-label="Correo electrónico"
              className="min-w-0 flex-1 rounded-full bg-transparent px-4 text-foreground outline-hidden"
            />
            <button
              disabled={state === "sending"}
              className="rounded-full bg-primary px-6 py-2.5 font-bold"
            >
              Suscribirme
            </button>
          </form>
        )}
        {state === "error" && (
          <p className="mt-3 text-sm">No pudimos guardar tu correo. Intenta de nuevo más tarde.</p>
        )}
      </div>
      <CloudEdge className="text-background" />
    </section>
  );
}
