import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/admin/Grouped";
import { NAV } from "@/components/admin/nav";
import { SectionList } from "@/components/admin/SectionList";

export const Route = createFileRoute("/admin/_authed/ajustes/")({
  component: function Section() {
    const { admin } = Route.useRouteContext();
    return (
      <>
        <PageHeader title="Ajustes" />
        <SectionList items={NAV[2]!.items.filter((i) => !i.ownerOnly || admin.isOwner)} />
      </>
    );
  },
});
