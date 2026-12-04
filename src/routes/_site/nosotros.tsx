import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, notFound } from "@tanstack/react-router";

import { Markdown } from "@/components/site/Markdown";
import { pageMeta, pageQuery, shellQuery } from "@/lib/site";

export const Route = createFileRoute("/_site/nosotros")({
  loader: async ({ context }) => {
    const [page, shell] = await Promise.all([
      context.queryClient.ensureQueryData(pageQuery("nosotros")),
      context.queryClient.ensureQueryData(shellQuery),
    ]);
    if (!page) throw notFound();
    return {
      title: page.seoTitle || `Nosotros — ${shell.settings.storeName}`,
      description: page.seoDescription || page.title,
    };
  },
  head: ({ loaderData }) => ({
    meta: loaderData ? pageMeta(loaderData.title, loaderData.description) : [],
  }),
  component: About,
});

function About() {
  const { data: page } = useSuspenseQuery(pageQuery("nosotros"));
  if (!page) return null;
  return (
    <div
      className={`mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 ${page.imageUrl ? "md:grid-cols-2" : ""}`}
    >
      {page.imageUrl && (
        <img
          src={page.imageUrl}
          alt=""
          className="aspect-square w-full rounded-[3rem] object-cover"
        />
      )}
      <div>
        <p className="font-semibold text-primary">Nuestra historia</p>
        <h1 className="mt-1 mb-5 text-4xl font-semibold">{page.title}</h1>
        <Markdown>{page.body}</Markdown>
      </div>
    </div>
  );
}
