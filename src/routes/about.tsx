import { createFileRoute } from "@tanstack/react-router";
import { images } from "@/lib/shop";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "About us — Kidloo" }, { name: "description", content: "The story behind Kidloo baby and kids clothing." }, { property: "og:title", content: "About us — Kidloo" }, { property: "og:description", content: "The story behind Kidloo baby and kids clothing." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] }),
  component: () => (
    <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 md:grid-cols-2">
      <img src={images.age2} alt="Toddler in mint sweater" className="aspect-square w-full rounded-[3rem] object-cover" />
      <div>
        <p className="font-semibold text-primary">Our story</p>
        <h1 className="mt-1 text-4xl font-semibold">Made by parents, for little ones</h1>
        <p className="mt-5 leading-relaxed text-muted-foreground">Kidloo started at a kitchen table with one simple wish: clothes that are as soft and joyful as childhood itself. Today we design every piece with organic fabrics, easy fastenings and playful colours.</p>
        <p className="mt-4 leading-relaxed text-muted-foreground">We work with small, certified workshops and pack every order in recyclable materials — because the world our kids grow up in matters too.</p>
      </div>
    </div>
  ),
});
