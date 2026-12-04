import { createFileRoute } from "@tanstack/react-router";

import { EmptyState, PageHeader } from "@/components/admin/Grouped";

// Placeholder — implemented in a later task of the plan.
export const Route = createFileRoute("/admin/_authed/sitio/instagram")({
  component: () => (
    <>
      <PageHeader title="Instagram" />
      <EmptyState title="Próximamente" />
    </>
  ),
});
