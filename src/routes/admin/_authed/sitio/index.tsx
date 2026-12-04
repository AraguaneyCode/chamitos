import { createFileRoute } from "@tanstack/react-router";

import { PageHeader } from "@/components/admin/Grouped";
import { NAV } from "@/components/admin/nav";
import { SectionList } from "@/components/admin/SectionList";

export const Route = createFileRoute("/admin/_authed/sitio/")({
  component: function Section() {
    const { admin } = Route.useRouteContext();
    return (
      <>
        <PageHeader title="Sitio" />
        <SectionList items={NAV[1]!.items.filter((i) => !i.ownerOnly || admin.isOwner)} />
      </>
    );
  },
});
