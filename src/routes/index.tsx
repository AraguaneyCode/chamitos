import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Truck, ShieldCheck, RotateCcw, Headphones, Check, ChevronLeft, ChevronRight } from "lucide-react";
import { images, products, categories, ages } from "@/lib/shop";
import { ProductCard } from "@/components/site/ProductCard";
import { CloudEdge, SectionTitle, Sun } from "@/components/site/Decor";

export const Route = createFileRoute("/")({
  head: () => ({ meta: [{ title: "Baby & Kids Clothing — Kidloo" }, { name: "description", content: "Soft, playful clothing for babies and little kids — organic cotton, cosy knits and everyday favourites." }, { property: "og:title", content: "Baby & Kids Clothing — Kidloo" }, { property: "og:description", content: "Soft, playful clothing for babies and little kids — organic cotton, cosy knits and everyday favourites." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: Index,
});

const ageImgs = [images.p6, images.p3, images.hero, images.age4];
const ageBg = ["bg-sunny/40", "bg-secondary", "bg-primary/20", "bg-peach/50"];
const reviews = [
  { q: "The softest clothes we've ever bought. My daughter lives in the mint sweater and it still looks brand new after months of washing.", n: "Emma R.", r: "Mom of two" },
  { q: "Fast shipping, beautiful packaging, and the snowsuit kept our little one so warm all winter. We'll be back!", n: "Daniel P.", r: "First-time dad" },
  { q: "Lovely quality and the sizes are spot on. Kidloo is now my go-to gift shop for baby showers.", n: "Sofia M.", r: "Proud auntie" },
];
const posts = [
  { t: "How to build a capsule wardrobe for your baby", img: images.p6 },
  { t: "Dressing toddlers for chilly park days", img: images.p3 },
  { t: "Why organic cotton matters for sensitive skin", img: images.age2 },
  { t: "Our favourite outfits for first birthdays", img: images.age4 },
];

function Index() {
  const [tab, setTab] = useState("All");
  const [rev, setRev] = useState(0);
  const [joined, setJoined] = useState(false);
  const tabs = ["All", "New", "Sale"];
  const shown = tab === "Sale" ? products.filter((p) => p.oldPrice) : tab === "New" ? products.slice(3, 8) : products;
  const r = reviews[rev] ?? reviews[0]!;
  return (
    <>
      <section className="relative overflow-hidden bg-sky text-primary-foreground">
        <div className="mx-auto grid max-w-7xl items-center gap-8 px-4 pt-14 md:grid-cols-2 md:pt-20">
          <div className="pb-10 md:pb-24">
            <p className="mb-3 inline-block rounded-full bg-background/20 px-4 py-1 text-sm font-semibold">New autumn collection</p>
            <h1 className="text-5xl font-bold leading-tight md:text-6xl">Choose the Right Clothes!</h1>
            <p className="mt-4 max-w-md text-lg opacity-90">Soft, playful outfits made from organic cotton — gentle on tiny skin and ready for every adventure.</p>
            <div className="mt-8 flex gap-3">
              <Link to="/shop" className="rounded-full bg-primary px-7 py-3 font-bold shadow-lg transition hover:scale-105">Shop now</Link>
              <Link to="/about" className="rounded-full bg-background/20 px-7 py-3 font-bold hover:bg-background/30">Our story</Link>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <div className="absolute inset-6 rounded-full bg-peach" />
            <img src={images.hero} alt="Happy toddler in denim overalls" fetchPriority="high" className="relative aspect-square w-full rounded-full object-cover p-6" />
            <Sun className="absolute -right-2 top-4 h-16 w-16" />
          </div>
        </div>
        <CloudEdge className="text-background" />
      </section>

      <section className="mx-auto max-w-4xl px-4 py-20 text-center">
        <SectionTitle title="Inspiring Little Adventures" />
        <p className="-mt-4 text-lg leading-relaxed text-muted-foreground">At Kidloo we design clothes that let kids be kids. Every piece is made from soft, breathable fabrics, tested for comfort, and built to last through crawling, climbing and countless washes — so you can hand them down with love.</p>
      </section>

      <section className="mx-auto grid max-w-7xl grid-cols-2 gap-5 px-4 md:grid-cols-4">
        {ages.map((a, i) => (
          <Link key={a} to="/shop" search={{ age: a }} className="group text-center">
            <div className={`overflow-hidden rounded-3xl ${ageBg[i]}`}>
              <img src={ageImgs[i]} alt={a} loading="lazy" className="aspect-[3/4] w-full object-cover transition group-hover:scale-105" />
            </div>
            <h3 className="mt-3 text-lg font-semibold">{a}</h3>
            <p className="text-sm text-muted-foreground">{products.filter((p) => p.age === a).length} products</p>
          </Link>
        ))}
      </section>

      <section className="mx-auto max-w-5xl px-4 py-24">
        <SectionTitle title="Top Categories" sub="Find everything your little one needs, from first bodysuits to cosy winter layers." />
        <div className="flex flex-wrap justify-center gap-3">
          {categories.map((c) => (
            <Link key={c} to="/shop" search={{ category: c }} className="rounded-full border-2 border-border bg-card px-6 py-2.5 font-semibold transition hover:border-primary hover:bg-primary hover:text-primary-foreground">{c}</Link>
          ))}
        </div>
      </section>

      <section className="text-sky-soft">
        <CloudEdge />
        <div className="bg-sky-soft text-foreground">
          <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 md:grid-cols-2">
            <div className="relative mx-auto w-full max-w-md">
              <div className="absolute inset-0 translate-x-4 translate-y-4 rounded-[3rem] bg-peach" />
              <img src={images.age4} alt="Girl in navy pinafore dress" loading="lazy" className="relative aspect-square w-full rounded-[3rem] object-cover" />
            </div>
            <div>
              <p className="font-semibold text-primary">Why parents love us</p>
              <h2 className="mt-1 text-4xl font-semibold">What We Offer</h2>
              <ul className="mt-6 space-y-5">
                {[["Organic fabrics", "GOTS-certified cotton that's gentle on sensitive skin."], ["Thoughtful design", "Snaps, stretch and roomy fits for easy changes."], ["Made to last", "Durable pieces you can pass down to the next little one."]].map(([t, d]) => (
                  <li key={t} className="flex gap-4">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground"><Check className="h-5 w-5" /></span>
                    <div><h3 className="text-lg font-semibold">{t}</h3><p className="text-muted-foreground">{d}</p></div>
                  </li>
                ))}
              </ul>
              <Link to="/about" className="mt-8 inline-block rounded-full bg-primary px-7 py-3 font-bold text-primary-foreground hover:scale-105">Learn more</Link>
            </div>
          </div>
        </div>
        <CloudEdge flip />
      </section>

      <section className="mx-auto max-w-7xl px-4 py-24">
        <SectionTitle title="Featured Products" />
        <div className="mb-8 flex justify-center gap-2">
          {tabs.map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`rounded-full px-5 py-2 font-semibold transition ${tab === t ? "bg-sky text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-accent"}`}>{t}</button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4">{shown.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      </section>

      <section className="bg-accent">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-around gap-6 px-4 py-10 font-display text-2xl font-bold text-accent-foreground/60">
          {["Little Lamb", "Bubbly", "Cotton Cloud", "Tiny Toes", "Hoppy", "Wee Bee"].map((b) => <span key={b}>{b}</span>)}
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-24">
        <div className="relative rounded-[3rem] bg-sky-soft px-8 py-14 text-center md:px-20">
          <p className="text-xl leading-relaxed md:text-2xl">“{r.q}”</p>
          <p className="mt-6 font-display text-lg font-semibold">{r.n}</p>
          <p className="text-sm text-muted-foreground">{r.r}</p>
          <button aria-label="Previous review" onClick={() => setRev((rev + reviews.length - 1) % reviews.length)} className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-card p-2 shadow"><ChevronLeft /></button>
          <button aria-label="Next review" onClick={() => setRev((rev + 1) % reviews.length)} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-card p-2 shadow"><ChevronRight /></button>
        </div>
        <div className="mt-14 grid grid-cols-2 gap-6 md:grid-cols-4">
          {[[Truck, "Free Shipping", "On orders over $50"], [ShieldCheck, "Secure Payment", "100% protected"], [RotateCcw, "Easy Returns", "30-day policy"], [Headphones, "Online Support", "7 days a week"]].map(([I, t, d]) => {
            const Icon = I as typeof Truck;
            return <div key={t as string} className="flex gap-3"><Icon className="h-8 w-8 shrink-0 text-sky" /><div><p className="font-semibold">{t as string}</p><p className="text-sm text-muted-foreground">{d as string}</p></div></div>;
          })}
        </div>
      </section>

      <section className="relative text-sky">
        <CloudEdge flip className="text-background" />
        <div className="bg-sky py-16 text-center text-primary-foreground">
          <Sun className="mx-auto h-12 w-12" />
          <h2 className="mt-2 text-4xl font-semibold">Newsletter</h2>
          <p className="mt-2 opacity-90">Get 10% off your first order and early access to new drops.</p>
          {joined ? (
            <p className="mt-6 font-semibold">Thanks for joining! Check your inbox. 💌</p>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); setJoined(true); }} className="mx-auto mt-6 flex max-w-md gap-2 rounded-full bg-background p-1.5">
              <input required type="email" placeholder="Your email address" aria-label="Email" className="min-w-0 flex-1 rounded-full bg-transparent px-4 text-foreground outline-hidden" />
              <button className="rounded-full bg-primary px-6 py-2.5 font-bold">Subscribe</button>
            </form>
          )}
        </div>
        <CloudEdge className="text-background" />
      </section>

      <section className="mx-auto max-w-7xl px-4 py-20">
        <SectionTitle title="Our Recent Blog Entries" />
        <div className="grid gap-6 sm:grid-cols-2 md:grid-cols-4">
          {posts.map((p) => (
            <article key={p.t} className="overflow-hidden rounded-3xl bg-card ring-1 ring-border">
              <img src={p.img} alt="" loading="lazy" className="aspect-[4/3] w-full object-cover" />
              <div className="p-5">
                <h3 className="font-semibold leading-snug">{p.t}</h3>
                <p className="mt-2 text-sm text-muted-foreground">Simple tips from our team of parents and designers.</p>
                <span className="mt-4 inline-block rounded-full bg-primary px-4 py-1.5 text-sm font-bold text-primary-foreground">Read more</span>
              </div>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
