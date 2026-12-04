import { createFileRoute, redirect } from "@tanstack/react-router";

// Old English URL (pre-Spanish site) kept so shared links keep working.
export const Route = createFileRoute("/cart")({
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/carrito", search: search as never, statusCode: 301 });
  },
});
