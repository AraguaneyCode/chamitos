import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { getAdminFn } from "@/server/fns/admin-auth";

export const Route = createFileRoute("/admin/_authed")({
  beforeLoad: async ({ location }) => {
    const admin = await getAdminFn();
    if (!admin) throw redirect({ to: "/admin/login", search: { next: location.pathname } });
    return { admin };
  },
  component: () => <Outlet />,
});
