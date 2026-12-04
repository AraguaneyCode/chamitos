import { createFileRoute, redirect } from "@tanstack/react-router";

// Old English URL (pre-Spanish site) kept so shared links keep working.
export const Route = createFileRoute("/products/$id")({
  beforeLoad: ({ params }) => {
    throw redirect({ to: "/productos/$slug", params: { slug: params.id }, statusCode: 301 });
  },
});
