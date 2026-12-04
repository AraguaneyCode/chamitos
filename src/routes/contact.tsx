import { createFileRoute, redirect } from "@tanstack/react-router";

// Old English URL (pre-Spanish site) kept so shared links keep working.
export const Route = createFileRoute("/contact")({
  beforeLoad: ({ search }) => {
    throw redirect({ to: "/contacto", search: search as never, statusCode: 301 });
  },
});
