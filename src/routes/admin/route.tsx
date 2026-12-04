import { createFileRoute, Outlet } from "@tanstack/react-router";

import { Toaster } from "@/components/ui/sonner";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [{ title: "Administración" }, { name: "robots", content: "noindex, nofollow" }],
  }),
  component: () => (
    <div className="admin">
      <Outlet />
      <Toaster position="top-center" />
    </div>
  ),
});
