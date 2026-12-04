import { createFileRoute, redirect } from "@tanstack/react-router";

import { AdminShell } from "@/components/admin/AdminShell";

import { getAdminFn } from "@/server/fns/admin-auth";

export const Route = createFileRoute("/admin/_authed")({
  beforeLoad: async ({ location }) => {
    const admin = await getAdminFn();
    if (!admin) throw redirect({ to: "/admin/login", search: { next: location.pathname } });
    return { admin };
  },
  component: function Authed() {
    const { admin } = Route.useRouteContext();
    return <AdminShell admin={admin} />;
  },
});
