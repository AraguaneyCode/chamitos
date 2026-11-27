import { createFileRoute, Link } from "@tanstack/react-router";
import { products, categories, ages } from "@/lib/shop";
import { ProductCard } from "@/components/site/ProductCard";

type Search = { category?: string; age?: string; sort?: string };

export const Route = createFileRoute("/shop")({
  validateSearch: (s: Record<string, unknown>): Search => {
    const o: Search = {};
    if (typeof s["category"] === "string") o.category = s["category"];
    if (typeof s["age"] === "string") o.age = s["age"];
    if (typeof s["sort"] === "string") o.sort = s["sort"];
    return o;
  },
  head: () => ({ meta: [{ title: "Shop — Kidloo" }, { name: "description", content: "Browse baby and kids clothing by age and category." }, { property: "og:title", content: "Shop — Kidloo" }, { property: "og:description", content: "Browse baby and kids clothing by age and category." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Shop,
});

function Chip({ active, children, search }: { active: boolean; children: string; search: (p: Search) => Search }) {
  return <Link to="/shop" search={search} className={`rounded-full px-4 py-1.5 text-sm font-semibold transition ${active ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"}`}>{children}</Link>;
}

function Shop() {
  const { category, age, sort } = Route.useSearch();
  let list = products.filter((p) => (!category || p.category === category) && (!age || p.age === age));
  if (sort === "low") list = [...list].sort((a, b) => a.price - b.price);
  if (sort === "high") list = [...list].sort((a, b) => b.price - a.price);
  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <h1 className="text-4xl font-semibold">Shop</h1>
      <p className="mt-1 text-muted-foreground">{list.length} products</p>
      <div className="mt-8 grid gap-10 md:grid-cols-[220px_1fr]">
        <aside className="space-y-6">
          <div>
            <h2 className="mb-3 font-semibold">Category</h2>
            <div className="flex flex-wrap gap-2">
              <Chip active={!category} search={(p) => { const { category: _c, ...rest } = p; return rest; }}>All</Chip>
              {categories.map((c) => <Chip key={c} active={category === c} search={(p) => ({ ...p, category: c })}>{c}</Chip>)}
            </div>
          </div>
          <div>
            <h2 className="mb-3 font-semibold">Age</h2>
            <div className="flex flex-wrap gap-2">
              <Chip active={!age} search={(p) => { const { age: _a, ...rest } = p; return rest; }}>All</Chip>
              {ages.map((a) => <Chip key={a} active={age === a} search={(p) => ({ ...p, age: a })}>{a}</Chip>)}
            </div>
          </div>
          <div>
            <h2 className="mb-3 font-semibold">Sort</h2>
            <div className="flex flex-wrap gap-2">
              <Chip active={sort === "low"} search={(p) => ({ ...p, sort: "low" })}>Price: low</Chip>
              <Chip active={sort === "high"} search={(p) => ({ ...p, sort: "high" })}>Price: high</Chip>
            </div>
          </div>
        </aside>
        <div>
          {list.length === 0 ? (
            <div className="rounded-3xl bg-sky-soft p-12 text-center"><p className="text-lg">No products match these filters.</p><Link to="/shop" className="mt-4 inline-block font-bold text-primary">Clear filters</Link></div>
          ) : (
            <div className="grid grid-cols-2 gap-5 lg:grid-cols-3">{list.map((p) => <ProductCard key={p.id} p={p} />)}</div>
          )}
        </div>
      </div>
    </div>
  );
}
