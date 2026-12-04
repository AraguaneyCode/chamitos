import { Instagram } from "lucide-react";

import { SectionTitle } from "@/components/site/Decor";
import type { ContentValue } from "@/shared/content";
import type { PublicSettings } from "@/shared/types";

/** Replaces the old blog section: a grid of admin-uploaded photos linking to the store's Instagram. */
export function InstagramBlock({
  block,
  settings,
}: {
  block: ContentValue<"home.instagram">;
  settings: PublicSettings;
}) {
  const href =
    settings.instagramUrl ||
    (settings.instagramHandle
      ? `https://instagram.com/${settings.instagramHandle.replace(/^@/, "")}`
      : "");
  return (
    <section className="mx-auto max-w-7xl px-4 py-20">
      <SectionTitle title={block.title} sub={block.subtitle} />
      {block.images.length > 0 && (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-6">
          {block.images.map((img, i) => {
            const tile = (
              <img
                src={img.url}
                alt=""
                loading="lazy"
                className="aspect-square w-full rounded-3xl object-cover transition hover:scale-[1.03]"
              />
            );
            return href ? (
              <a
                key={img.url + i}
                href={href}
                target="_blank"
                rel="noreferrer"
                aria-label={`Ver en Instagram (${i + 1})`}
              >
                {tile}
              </a>
            ) : (
              <div key={img.url + i}>{tile}</div>
            );
          })}
        </div>
      )}
      {href && (
        <div className="mt-8 text-center">
          <a
            href={href}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3 font-bold text-primary-foreground hover:scale-105"
          >
            <Instagram className="h-5 w-5" />
            {settings.instagramHandle
              ? `Seguir a ${settings.instagramHandle.startsWith("@") ? settings.instagramHandle : `@${settings.instagramHandle}`}`
              : "Síguenos"}
          </a>
        </div>
      )}
    </section>
  );
}
