import { useQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { Download } from "lucide-react";

import { formatShortDate } from "@/components/admin/format";
import { buttonPlain, EmptyState, PageHeader } from "@/components/admin/Grouped";
import { listSubscribersFn, subscribersCsvFn } from "@/server/fns/admin-settings";

export const Route = createFileRoute("/admin/_authed/ajustes/suscriptores")({
  component: Subscribers,
});

async function download() {
  const csv = await subscribersCsvFn();
  const url = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
  const a = Object.assign(document.createElement("a"), {
    href: url,
    download: `suscriptores-${new Date().toISOString().slice(0, 10)}.csv`,
  });
  a.click();
  URL.revokeObjectURL(url);
}

function Subscribers() {
  const { data } = useQuery({
    queryKey: ["admin", "subscribers"],
    queryFn: () => listSubscribersFn(),
  });
  return (
    <>
      <PageHeader
        title="Suscriptores"
        subtitle="Correos del formulario «Boletín» del inicio."
        actions={
          data?.length ? (
            <button onClick={() => void download()} className={buttonPlain}>
              <Download className="h-4 w-4" /> Exportar CSV
            </button>
          ) : undefined
        }
      />
      {data && !data.length && (
        <EmptyState
          title="Sin suscriptores"
          text="Activa el bloque «Boletín» en Sitio › Inicio para recibir correos."
        />
      )}
      {!!data?.length && (
        <ul className="divide-y divide-a-separator overflow-hidden rounded-xl bg-a-grouped">
          {data.map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between gap-3 px-4 py-2.5 text-[15px]"
            >
              <span className="truncate">{s.email}</span>
              <span className="shrink-0 text-[13px] text-a-secondary">
                {formatShortDate(s.createdAt)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
