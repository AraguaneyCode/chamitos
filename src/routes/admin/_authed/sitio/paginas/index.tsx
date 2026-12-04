import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Plus } from "lucide-react";

import { buttonPrimary, PageHeader } from "@/components/admin/Grouped";
import { listPagesFn } from "@/server/fns/admin-content";

export const Route = createFileRoute("/admin/_authed/sitio/paginas/")({
  component: Pages,
});

function Pages() {
  const { data } = useQuery({ queryKey: ["admin", "pages"], queryFn: () => listPagesFn() });
  return (
    <>
      <PageHeader
        title="Páginas"
        subtitle="Nosotros, envíos, guía de tallas y cualquier página informativa."
        actions={
          <Link
            to="/admin/sitio/paginas/$slug"
            params={{ slug: "nueva" }}
            className={buttonPrimary}
          >
            <Plus className="h-4 w-4" /> Nueva
          </Link>
        }
      />
      <ul className="divide-y divide-a-separator overflow-hidden rounded-xl bg-a-grouped">
        {data?.map((p) => (
          <li key={p.id}>
            <Link
              to="/admin/sitio/paginas/$slug"
              params={{ slug: p.slug }}
              className="flex items-center gap-3 px-4 py-2.5 active:bg-a-fill"
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[15px]">{p.title}</span>
                <span className="text-[13px] text-a-secondary">
                  {p.slug === "nosotros" ? "/nosotros" : `/p/${p.slug}`}
                  {!p.visible && " · oculta"}
                </span>
              </span>
              <ChevronRight className="h-4 w-4 text-a-secondary" />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
