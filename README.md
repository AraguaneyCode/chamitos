# Kidloo — tienda de ropa infantil

Storefront in Spanish with WhatsApp checkout and an admin CMS at `/admin`.
TanStack Start + MySQL (Drizzle) + DigitalOcean Spaces, deployed on Vercel.

## Local development

Requirements: Node 22+, Docker.

```sh
npm install
docker compose up -d            # MySQL 8 on localhost:3307 (databases kidloo, kidloo_test)
cp .env.example .env.local      # local values, git-ignored
npm run db:migrate
npm run db:seed                 # demo catalog + content (Spanish)
npm run create-owner -- --email you@example.com --name "Tu nombre"
npm run dev                     # http://localhost:3000, admin at /admin
```

In development uploaded images are stored in `./.uploads` (`STORAGE_DRIVER=local`).

## Tests

```sh
npm test               # all projects (client + server; server needs Docker MySQL)
npm run test:server    # database/service tests only
```

## Production

Vercel (app) + DigitalOcean Managed MySQL + DigitalOcean Spaces. See `docs/deploy.md`.
