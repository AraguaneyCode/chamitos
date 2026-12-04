# Kidloo — agent notes

- Package manager: **npm**. Node 22+.
- Stack: TanStack Start (file routes in `src/routes`), Tailwind v4 (`src/styles.css`), shadcn/ui in `src/components/ui`.
- Server-only code lives in `src/server/**` and files end in `.server.ts`; never import them from components.
  UI reaches the server only through `createServerFn` functions in `src/server/fns/*.ts`.
- Pure logic shared by client and server lives in `src/shared/`.
- Money is integer cents (USD) everywhere; format with `formatMoney` (`$1.250,00`).
- Public UI text is Spanish. Content comes from the database (admin CMS); only functional labels are hard-coded.
- Database: MySQL via Drizzle. Change `src/server/db/schema.ts`, then `npm run db:generate`; never hand-edit generated migrations.
- Secrets only in env vars (`.env.local` locally, Vercel settings in production). Never commit them.
- Design spec: `docs/superpowers/specs/2026-12-04-marketplace-admin-cms-design.md`.
