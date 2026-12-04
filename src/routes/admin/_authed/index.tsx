import { createFileRoute } from "@tanstack/react-router";

// Dashboard — built in Task 14.
export const Route = createFileRoute("/admin/_authed/")({
  component: function Resumen() {
    const { admin } = Route.useRouteContext();
    return <p className="p-8">Hola, {admin.name}</p>;
  },
});
