import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";

import { Markdown } from "@/components/site/Markdown";
import { pageMeta, pageQuery, shellQuery } from "@/lib/site";

export const Route = createFileRoute("/_site/p/$slug")({
  loader: async ({ context, params }) => {
    const [page, shell] = await Promise.all([
      context.queryClient.ensureQueryData(pageQuery(params.slug)),
      context.queryClient.ensureQueryData(shellQuery),
    ]);
    if (!page) throw notFound();
    return {
      title: page.seoTitle || `${page.title} — ${shell.settings.storeName}`,
      description: page.seoDescription || page.title,
    };
  },
  head: ({ loaderData }) => ({
    meta: loaderData ? pageMeta(loaderData.title, loaderData.description) : [],
  }),
  notFoundComponent: () => (
    <div className="mx-auto max-w-md py-24 text-center">
      <h1 className="text-3xl font-semibold">Página no encontrada</h1>
      <Link to="/" className="mt-4 inline-block font-bold text-primary">
        Ir al inicio
      </Link>
    </div>
  ),
  component: CmsPage,
});

function CmsPage() {
  const { slug } = Route.useParams();
  const { data: page } = useSuspenseQuery(pageQuery(slug));
  if (!page) return null;
  return (
    <article className="mx-auto max-w-3xl px-4 py-16">
      <h1 className="mb-6 text-4xl font-semibold">{page.title}</h1>
      {page.imageUrl && (
        <img
          src={page.imageUrl}
          alt=""
          className="mb-8 aspect-[16/9] w-full rounded-[2rem] object-cover"
        />
      )}
      <Markdown>{page.body}</Markdown>
    </article>
  );
}
