import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { z } from "zod";

import { ProductCard } from "@/components/site/ProductCard";
import { pageMeta, productsQuery, shellQuery, useSiteShell } from "@/lib/site";

const searchSchema = z.object({
  category: z.string().optional().catch(undefined),
  age: z.string().optional().catch(undefined),
  sort: z.enum(["low", "high"]).optional().catch(undefined),
  tab: z.enum(["new", "sale"]).optional().catch(undefined),
});
type Search = z.infer<typeof searchSchema>;

export const Route = createFileRoute("/_site/tienda")({
  validateSearch: searchSchema,
  loaderDeps: ({ search }) => search,
  loader: async ({ context, deps }) => {
    await context.queryClient.ensureQueryData(productsQuery(deps));
    return context.queryClient.ensureQueryData(shellQuery);
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? pageMeta(
          `${loaderData.content["shop.header"].title} — ${loaderData.settings.storeName}`,
          "Ropa para bebés y niños por edad y categoría.",
        )
      : [],
  }),
  component: Shop,
});

function Chip({
  active,
  children,
  search,
}: {
  active: boolean;
  children: string;
  search: (p: Search) => Search;
}) {
  return (
    <Link
      to="/tienda"
      search={search}
      className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${active ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"}`}
    >
      {children}
    </Link>
  );
}

function Shop() {
  const search = Route.useSearch();
  const { category, age, sort, tab } = search;
  const { categories, ageGroups, content } = useSiteShell();
  const { data: list } = useSuspenseQuery(productsQuery(search));
  const header = content["shop.header"];
  const without = (key: keyof Search) => (p: Search) => {
    const next = { ...p };
    delete next[key];
    return next;
  };
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-4xl font-semibold">{header.title}</h1>
      {header.subtitle && <p className="mt-1 text-muted-foreground">{header.subtitle}</p>}
      <p className="mt-1 text-muted-foreground">
        {list.length} {list.length === 1 ? "producto" : "productos"}
      </p>
      <div className="mt-8 grid gap-10 md:grid-cols-[220px_1fr]">
        <aside className="space-y-6">
          <div>
            <h2 className="mb-3 font-semibold">Categoría</h2>
            <div className="flex flex-wrap gap-2">
              <Chip active={!category} search={without("category")}>
                Todas
              </Chip>
              {categories.map((c) => (
                <Chip
                  key={c.id}
                  active={category === c.slug}
                  search={(p) => ({ ...p, category: c.slug })}
                >
                  {c.name}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-3 font-semibold">Edad</h2>
            <div className="flex flex-wrap gap-2">
              <Chip active={!age} search={without("age")}>
                Todas
              </Chip>
              {ageGroups.map((a) => (
                <Chip key={a.id} active={age === a.slug} search={(p) => ({ ...p, age: a.slug })}>
                  {a.name}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <h2 className="mb-3 font-semibold">Mostrar</h2>
            <div className="flex flex-wrap gap-2">
              <Chip active={!tab} search={without("tab")}>
                Todo
              </Chip>
              <Chip active={tab === "new"} search={(p) => ({ ...p, tab: "new" })}>
                Nuevos
              </Chip>
              <Chip active={tab === "sale"} search={(p) => ({ ...p, tab: "sale" })}>
                Ofertas
              </Chip>
            </div>
          </div>
          <div>
            <h2 className="mb-3 font-semibold">Ordenar</h2>
            <div className="flex flex-wrap gap-2">
              <Chip active={sort === "low"} search={(p) => ({ ...p, sort: "low" })}>
                Precio: menor
              </Chip>
              <Chip active={sort === "high"} search={(p) => ({ ...p, sort: "high" })}>
                Precio: mayor
              </Chip>
            </div>
          </div>
        </aside>
        <div>
          {list.length === 0 ? (
            <div className="rounded-3xl bg-sky-soft p-12 text-center">
              <p className="text-lg">No hay productos con estos filtros.</p>
              <Link to="/tienda" className="mt-4 inline-block font-bold text-primary">
                Quitar filtros
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-5 lg:grid-cols-3">
              {list.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
