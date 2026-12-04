# Kidloo — Storefront, WhatsApp Checkout & Admin CMS

Date: 2026-12-04 · Status: draft for approval (builder check + owner answers incorporated)

## 1. Intent

A Venezuelan shop selling baby and kids clothing needs its Lovable-generated
storefront (currently "Kidloo", all content hard-coded, English, fake card
checkout) turned into a real shop:

- **Public site** — keeps today's look; in Spanish; prices in USD; customers buy
  without an account; checkout sends the order to the shop's WhatsApp.
- **Admin** — a single dashboard, Apple-style, that works as a CMS: products,
  categories, orders, every piece of site content and imagery, and store
  settings (including the WhatsApp number) are managed there. No developer
  needed for day-to-day changes.

Why WhatsApp: that's how Venezuelan small shops close sales today — payment
(Pago Móvil, Zelle, cash) and delivery are confirmed in chat. The site's job is
to deliver a clean, complete order into that chat, and to keep a record of it.

## 2. Goals, non-goals, anti-goals

**Goals**
1. Every piece of public content is editable from the admin (scope in §7).
2. Checkout produces a saved order *and* a pre-filled WhatsApp message to the
   number set in the admin.
3. Orders are tracked with statuses in the admin; the dashboard shows sales.
4. Site in Spanish, prices in USD.
5. Public look unchanged (colors, Fredoka/Nunito, clouds, layout).

**Non-goals (v1)**
- Online payment, customer accounts, stock counts, discount codes.
- Bolívar pricing, multi-language.
- Email notifications, password-reset emails.
- Blog; Instagram API integration.

**Anti-goals** (failure even if it "works")
- An order is lost because WhatsApp didn't open.
- The owner has to ask a developer to change a banner, a price or a phone number.
- `main` stops building or deploying.
- Customers see a total that differs from what's saved (prices are always
  re-computed server-side).

## 3. Constraints

- **Lovable is removed entirely** (owner's decision): only the views (routes,
  components, styles, UI kit) are kept — see §12. The project becomes a plain
  TanStack Start + Vite app.
- **Hosting** (owner's decisions):
  - App (public site, admin and server code) on **Vercel**.
  - **DigitalOcean Managed MySQL 8** and **DO Spaces** — both **already exist**.
- **Environments** (owner's decision):
  - **Local development:** MySQL in Docker (`docker-compose.yml` in this repo)
    and **files stored on local disk**. No DigitalOcean access needed.
  - **Production:** Vercel + DO MySQL + DO Spaces.
  - No separate staging. Vercel preview deployments must not point at
    production data by default *(builder's call: preview env vars left unset
    unless the owner adds a staging DB later)*.
- **Vercel ↔ DO MySQL networking:** Vercel functions have dynamic egress IPs, so
  the DO cluster's "trusted sources" can't be limited to Vercel (static IPs need
  Vercel Secure Compute, an Enterprise feature). Production MySQL therefore
  accepts connections from the internet, protected by: **TLS required** (DO CA
  cert passed via env), a dedicated app user with only DML rights on the app
  schema, and a long random password. Migrations run with a separate user.
- **Serverless connections:** each function instance keeps a small mysql2 pool
  (≈ 3–5 connections); check the cluster's connection limit against expected
  concurrency *(builder's call on numbers)*. Any shared state (rate limits,
  sessions) lives in MySQL, not in memory.
- Secrets only in environment variables (Vercel project settings /
  git-ignored `.env.local`), never in the repo. Don't rewrite pushed history;
  work on a branch, merge when working.
- **Phone-first customers and owner.** Most shoppers arrive from Instagram on
  phones; the owner will often manage orders from a phone.

## 4. Approaches considered

| | Approach | Trade-off | Verdict |
|---|---|---|---|
| A | Lovable Cloud (Supabase) | Least code | Not chosen — owner wants MySQL + DO Spaces and is leaving Lovable |
| B | Headless CMS + separate orders backend | Fast content editing, but non-Apple editor UI and two admins | Ruled out — breaks "one dashboard" |
| C | Separate API on DigitalOcean called by the frontend | Was needed while the app ran on Cloudflare Workers (Lovable); two codebases | Dropped once Lovable was removed |
| **D** | **One TanStack Start app on Vercel**; its server functions talk to MySQL and Spaces directly | One codebase, one deploy; DB must accept internet connections (TLS + least-privilege user) | **Chosen by the owner** |

## 5. Architecture

```
Browser ──▶ TanStack Start app on Vercel
              │  server functions (createServerFn) + a few server routes
              ├─▶ DO Managed MySQL 8   (Drizzle ORM + mysql2, TLS)
              └─▶ DO Spaces            (S3 API: presign, delete)
Browser ──PUT (presigned URL)──▶ DO Spaces   (image uploads only)
```

- **Server code lives in `src/server/`** and is only imported from server
  functions/routes: `db/` (Drizzle schema, client), `storage/` (drivers),
  `services/` (orders, catalog, content, auth, whatsapp message), `auth/`.
  Shared zod schemas in `src/shared/` are used by forms and server alike.
- **Stack** *(builder's call)*: Drizzle ORM + drizzle-kit (migrations in
  `drizzle/`), mysql2, zod (already installed), argon2 or bcryptjs,
  `@aws-sdk/client-s3` + `@aws-sdk/s3-request-presigner`.
- **Env vars:** `DATABASE_URL`, `DATABASE_CA_CERT`, `SESSION_SECRET`,
  `STORAGE_DRIVER` (`local|spaces`), `SPACES_ENDPOINT`, `SPACES_REGION`,
  `SPACES_BUCKET`, `SPACES_KEY`, `SPACES_SECRET`, `SPACES_CDN_URL`,
  `PUBLIC_SITE_URL`.
- **Scripts:** `db:migrate`, `db:seed`, `create-owner`, `dev` (with Docker
  MySQL up). Production migrations are run deliberately (`npm run db:migrate`
  with production env) before deploying a schema change.

## 6. Data model (MySQL)

Money is stored as **integer cents (USD)**. All tables have `created_at`,
`updated_at`.

- **admin_users** — id, email (unique), name, password_hash, is_owner, active,
  last_login_at.
- **admin_sessions** — id, token_hash, admin_user_id, expires_at, user_agent.
- **rate_limits** — key (e.g. `order:<ip>`, `login:<ip>`), window_start, count.
- **settings** — single row (or key/value), validated by zod:
  store_name, logo_url, whatsapp_number (digits, country code, e.g.
  `584141234567`), contact_phone, contact_email, address, instagram_url,
  instagram_handle, facebook_url, tiktok_url, order_message_intro.
- **content** — `key` (PK) + `value` JSON, one row per editable section, each
  with its own zod schema:
  `home.hero`, `home.intro`, `home.ages_section`, `home.categories_section`,
  `home.offer` (eyebrow, title, image, 3 bullets, CTA),
  `home.featured`, `home.brands` (list of names), `home.trust_badges`
  (4 × icon from a fixed set, title, text), `home.newsletter`,
  `home.instagram` (title, handle, link, up to 6 uploaded images),
  `footer` (tagline, link columns → page slugs or URLs, copyright),
  `seo` (default title/description),
  `shop.header`, `cart.header`, `order_confirmation` (heading + intro text for
  Tienda, Carrito and the confirmation page).
  Each section has `visible: boolean`.
- **pages** — slug, title, body (Markdown), image_url, visible, seo fields.
  Seeded: `nosotros`, `envios`, `devoluciones`, `guia-de-tallas`,
  `preguntas-frecuentes`. Rendered at `/p/$slug`; `/nosotros` uses the
  existing About layout with the `nosotros` page.
- **categories** — name, slug, image_url, sort_order, active.
- **age_groups** — name, slug, image_url, sort_order, active (drives the
  "shop by age" tiles and the shop filter).
- **products** — slug, name, description, price_cents, compare_at_cents
  (nullable → "oferta"), category_id, age_group_id, is_active (published),
  is_featured, is_new, sort_order, archived_at (soft delete; products
  referenced by orders are never hard-deleted).
- **product_images** — product_id, url, storage_key, alt, sort_order
  (first = cover).
- **product_sizes** — product_id, label, sold_out, sort_order. A product with
  every size sold out shows as "Agotado".
- **delivery_methods** — name, description, cost_cents (nullable =
  "a convenir"), asks_location (estado + ciudad), asks_address
  (dirección + punto de referencia), asks_id_number (cédula),
  asks_agency_office (oficina MRW/Zoom/Tealca), active, sort_order.
- **payment_methods** — name, instructions (e.g. Pago Móvil data, shown on the
  confirmation page and appended to the WhatsApp message), active, sort_order.
- **orders** — number (sequential, starts at 1001), public_token (random,
  ≥ 128-bit, unique — used in the confirmation URL), status
  (`nuevo|confirmado|pagado|enviado|entregado|cancelado`), customer_name,
  customer_phone, id_number, state, city, address, reference, agency_office,
  delivery_method_id + **snapshot** name & cost, payment_method_id +
  snapshot name, customer_note, subtotal_cents, shipping_cents, total_cents,
  internal_note, whatsapp_text (the exact message generated).
- **order_items** — order_id, product_id (nullable), **snapshot** product
  name, size label, unit_price_cents, qty, line_total_cents.
- **order_events** — order_id, type (`status|shipping|items|note`),
  data JSON (from/to or before/after), admin_user_id, at.
- **reviews** — quote, author, role, active, sort_order.
- **subscribers** — email (unique), created_at (newsletter form).

## 7. Public site

All content translated to Spanish and loaded from the database; layout and
styling stay as they are.

**Scope of "editable"** (owner's decision): all content — home sections,
pages, footer, reviews, Instagram, contact data, SEO, and headings/intro text
of Tienda, Carrito and confirmation — is editable. Functional interface text
(button labels, form labels, checkout steps, error messages, nav labels) is
fixed Spanish in code.

**Routes:** `/`, `/tienda` (was `/shop`), `/productos/$slug`, `/carrito`,
`/checkout`, `/pedido/$token` (confirmation), `/nosotros`, `/contacto`,
`/p/$slug`. Old English paths redirect to the new ones.

- **Data loading:** route loaders call server functions; a single
  `getSiteShell` (settings + content + categories + age groups) feeds the
  header/footer. TanStack Query `staleTime` 60 s; admin edits appear within
  about a minute *(builder's call; may add CDN cache headers on public pages)*.
- **Home:** every section from `content`, hidden when `visible=false`. Featured
  tabs: Todos / Nuevos (`is_new`) / Ofertas (has `compare_at`). Reviews
  carousel from `reviews`. Blog section replaced by **Instagram block**:
  handle, follow button, grid of up to 6 admin-uploaded photos, each linking
  to the Instagram profile.
- **Newsletter:** saves the email to `subscribers` (admin can view/export CSV).
  Hidden by default *(builder's call)*.
- **Product page:** image gallery, per-product sizes (sold-out sizes shown
  disabled), price + struck-through compare price, "Agotado" state.
- **Cart:** localStorage as today (key renamed `kidloo-cart-v2`), lines =
  product id + size + qty. On load, lines are refreshed from the server;
  removed/sold-out items are flagged and excluded from checkout. Shipping line
  reads "Se calcula al elegir la entrega".
- **Checkout** (no account; card fields removed):
  1. Nombre y apellido, Teléfono (required).
  2. Delivery method (radio cards with cost or "a convenir").
  3. Fields that method asks for: estado + ciudad / dirección + punto de
     referencia / cédula / oficina de agencia.
  4. Payment method (radio cards).
  5. Nota opcional.
  6. Button: **"Enviar pedido por WhatsApp"**.
- **Order submission:** `createOrder` server function re-prices every line from
  the DB, rejects inactive products or sold-out sizes (returns which),
  validates required fields for the chosen delivery method, computes totals,
  saves the order in a transaction, builds the WhatsApp text, and returns
  `{ number, token, whatsappUrl }`. The client then sets
  `window.location.href = whatsappUrl` (`https://wa.me/<number>?text=…`),
  clears the cart, and the confirmation page `/pedido/$token` stays reachable
  with an **"Abrir WhatsApp de nuevo"** button and the payment instructions —
  so a failed hand-off never loses the order. The URL uses the random
  `public_token`, never the guessable number, and the page shows order number,
  items, totals and payment instructions but **no personal data** (name,
  phone, cédula, address) *(builder's call — privacy)*.
- **Abuse protection:** honeypot field + per-IP rate limit on `createOrder`
  (e.g. 10/hour) stored in `rate_limits`; IP from Vercel's `x-real-ip` /
  `x-forwarded-for` *(builder's call on numbers)*.
- **WhatsApp message** (built server-side, plain text, emoji-light):

  ```
  🧸 Nuevo pedido #1042 — Kidloo
  2× Suéter de punto menta (1-2A) — $72,00
  1× Body de algodón (0-6M) — $18,00
  Subtotal: $90,00 · Envío: a convenir
  Total: $90,00
  Nombre: María Pérez · 0414-1234567
  Entrega: MRW — Carabobo, Valencia · Oficina: MRW Av. Bolívar · C.I. 12345678
  Pago: Pago Móvil
  Nota: …
  ```
- **Contact page:** form replaced by a "Escríbenos por WhatsApp" button +
  contact details from settings *(builder's call — no inbox to maintain)*.
- **Money format:** `$72,00` (Venezuelan decimal comma) *(builder's call)*.

## 8. Admin (`/admin`)

Separate layout (no public header/footer). Spanish UI.

### Auth
- `/admin/login` → server function verifies the password, creates an
  `admin_sessions` row and sets a random session token in an **httpOnly,
  Secure, SameSite=Lax cookie** (30-day sliding expiry; only the token's hash
  is stored, so sessions can be revoked) *(builder's call)*. Every admin server
  function checks the session. Unauthenticated `/admin/*` redirects to login.
  Login attempts rate-limited per IP and per email.
- No public sign-up. The first owner is created with `npm run create-owner`.
  The owner can add/deactivate other admin users in **Ajustes › Usuarios**;
  everyone can change their own password. Lost password → the same script
  resets it (no email service in v1).
- All admins have the same permissions except managing users (owner only).

### Navigation
- **Desktop/tablet (≥ 768 px): sidebar**, two levels max, hideable
  (HIG `sidebars.md › Best practices`: "show no more than two levels",
  "consider letting people hide the sidebar", not hidden by default):
  - **Tienda:** Resumen · Pedidos (badge = count of `nuevo`) · Productos ·
    Categorías y edades
  - **Sitio:** Inicio · Páginas · Reseñas · Instagram · Pie de página
  - **Ajustes:** General · WhatsApp · Entrega · Pago · Usuarios
- **Phone (< 768 px): bottom tab bar** — Resumen, Pedidos, Productos, Sitio,
  Ajustes — with Sitio/Ajustes opening their sub-lists (HIG convention: tab
  bar on phone, sidebar on larger screens).

### Screens
- **Resumen:** KPI tiles (pedidos nuevos, ventas del mes, ticket promedio,
  pedidos por confirmar), 30-day sales bar chart (Recharts, already
  installed), best sellers, latest 5 orders. Sales count orders with status
  `pagado`, `enviado` or `entregado`, using `total_cents` (incl. shipping).
- **Pedidos:** search (number, name, phone) + segmented status filter; on
  desktop a split view (list | detail). Detail: items, customer and delivery
  data, totals, internal note, **"Abrir chat"** (wa.me link to the
  *customer's* phone), copy-message button.
  - **Status:** pill with **text + color** (never color alone). Any status can
    move to any other (the owner fixes mistakes freely); every change is
    logged in `order_events`; moving to `cancelado` asks for confirmation
    *(builder's call)*.
  - **Editing** (owner's decision): set the agreed delivery cost (for
    "a convenir" methods), change quantities, remove items. Totals are
    recomputed server-side and each change is logged in `order_events` with
    before/after amounts. Adding new products to an existing order is not
    supported. `whatsapp_text` keeps the original message.
- **Productos:** list with cover thumbnail, price, status chips (Publicado /
  Borrador / Agotado), search and category filter, drag to reorder. Editor:
  grouped form — Información, Precio, Fotos (drag-drop multi-upload, reorder,
  alt text), Tallas (add/remove/reorder, sold-out toggles), Organización
  (category, age group, Nuevo, Destacado), Visibilidad. Archive instead of
  delete.
- **Categorías y edades:** two reorderable lists with name + image.
- **Sitio › Inicio:** one grouped form per home section, in page order, each
  with a "Visible" toggle and a link to preview the page.
- **Sitio › Páginas:** list + Markdown editor with preview.
- **Sitio › Reseñas / Instagram / Pie de página:** simple editable lists.
- **Ajustes › General:** store name, logo, contact data, social links, SEO
  defaults, headings for Tienda/Carrito/confirmation. **WhatsApp:** number
  (validated: digits incl. country code, "Probar" link that opens wa.me),
  message intro. **Entrega / Pago:** reorderable lists of methods with the
  flags from §6. **Usuarios.** **Suscriptores** (list + CSV export).

### Visual system (Apple HIG applied to web)
- **Quiet utility, distinct from the playful storefront.** System font stack
  (`-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, system-ui`),
  neutral grouped backgrounds, inset grouped lists and forms in the style of
  iOS/macOS Settings, 10–12 px radii, hairline separators.
- **One accent, used sparingly:** the store's existing primary pink for
  primary buttons, selection and the active sidebar item only
  (HIG `branding.md`: brand color saved for primary actions and status).
- **Light and dark follow the OS** via `prefers-color-scheme`; no in-app
  toggle (HIG `dark-mode.md`; `settings.md › Best practices`: respect
  systemwide settings).
- **Translucent material only on floating chrome** (sidebar, top toolbar,
  tab bar) with `backdrop-filter`; content stays opaque. Respect
  `prefers-reduced-transparency` / `prefers-reduced-motion`.
- **Forms:** labels always visible, inline validation as you type, numeric
  inputs for prices, pickers over free text, sticky "Guardar cambios" bar
  shown only when there are unsaved changes, leave-page guard
  (HIG `entering-data.md › Best practices`: "Dynamically validate field
  values", "offer choices instead of requiring text entry").
- **Feedback:** toasts (sonner) for saves; confirmation dialogs with Cancelar
  only for destructive actions (archive product, delete method, cancel order).
- **Accessibility floor:** text ≥ 13 px desktop / 16 px mobile inputs (avoids
  iOS zoom), 44 px touch targets on phone, visible keyboard focus, every
  icon-only button has an `aria-label`, contrast ≥ 4.5:1 for body text.
- Built on the shadcn/ui components already in `src/components/ui`,
  restyled via admin-scoped CSS tokens (`.admin` scope) so the public theme
  is untouched.

## 9. Images (DO Spaces in production, local disk in development)

A `StorageDriver` interface (`presignPut`, `publicUrl`, `delete`) selected by
`STORAGE_DRIVER`:

- **`spaces`** (production): admin picks a file → client resizes to max
  1600 px and converts to WebP (JPEG fallback) → server function returns a
  presigned PUT URL (admin-only; content-type and ≤ 5 MB checked) → browser
  PUTs directly to Spaces → the CDN URL and storage key are saved on the
  record. Direct upload also avoids Vercel's ~4.5 MB function body limit.
  Objects under `products/`, `categories/`, `content/`, `instagram/`;
  public-read. Bucket CORS allows PUT from the production domain and
  localhost.
- **`local`** (development only; refuses to start on Vercel, whose filesystem
  is read-only): "presign" returns a short-lived signed URL to the app's own
  server route `PUT /api/uploads/:key`; files are written to `./.uploads/`
  (git-ignored) and served at `/files/*`. The admin's upload code is
  identical in both modes.
- Removing an image from a record deletes the object (best effort).

## 10. Seed data

`npm run db:seed` loads today's content so the site looks the same on day
one, translated to Spanish: the 8 demo products, 6 categories, 4 age groups,
3 reviews, all home sections, footer, the About text, default delivery
methods (Retiro en tienda; Delivery local; Envío MRW/Zoom/Tealca) and payment
methods (Pago Móvil, Zelle, Efectivo USD) with placeholder data. The 5
existing images (see §12) are uploaded through the active storage driver.

## 11. Testing

- **Server:** Vitest integration tests against the local Docker MySQL
  (separate test database) and the `local` storage driver: order pricing and
  validation, per-method required fields, sold-out rejection, order
  numbering, order edits and totals, status events, sessions/auth, rate
  limits, presign rules.
- **Client:** Vitest unit tests for the WhatsApp message builder, cart
  refresh logic, money formatting; component tests for checkout's conditional
  fields.
- Manual check on a phone: checkout → WhatsApp opens with the message;
  admin at phone width.

## 12. Removing Lovable

Keep: `src/routes/*` (views), `src/components/**`, `src/styles.css`,
`src/hooks`, `src/lib/utils.ts`, `src/router.tsx`, `public/`, tests.
Remove or replace:
- `@lovable.dev/vite-tanstack-config` → explicit `vite.config.ts` with the
  plugins it bundled (tanstackStart, viteReact, tailwindcss, tsconfig paths,
  nitro) using the **nitro `vercel` preset** instead of Cloudflare.
- `src/lib/lovable-error-reporting.ts` and its use in `__root.tsx`; keep a
  plain error boundary. Review `src/server.ts`, `src/start.ts`,
  `src/lib/error-capture.ts`, `src/lib/error-page.ts` and drop anything that
  only exists for Lovable/Workers.
- `.lovable/`, `AGENTS.md`'s Lovable block, Lovable sections in `README.md`
  (rewrite with local setup + Vercel deploy), `bunfig.toml`'s Lovable entries,
  the `author: Lovable` / `@Lovable` meta tags.
- `src/assets/*.asset.json` — these point to images on Lovable's CDN
  (`/__l5e/assets-v1/...`). The 5 images are downloaded once from the
  published Lovable site (or supplied by the owner) into `seed/images/` for
  the seed script.
- One package manager: npm (README and scripts use it); drop `bun.lock` and
  `bunfig.toml` *(builder's call)*.
- **Before pushing:** the owner disconnects the GitHub repo from the Lovable
  project, so these commits don't sync back into Lovable's editor.

## 13. Delivery order (suggested)

1. Remove Lovable, Vercel-ready build, Docker MySQL, Drizzle schema,
   migrations, seed, storage drivers.
2. Public pages on live data + Spanish + checkout/WhatsApp/confirmation.
3. Admin shell: auth, navigation, visual system.
4. Admin: Pedidos + Resumen, then Productos/Categorías, then Sitio, then
   Ajustes.
5. Production: run migrations against DO MySQL, configure Spaces CORS, set
   Vercel env vars, deploy, seed, create owner.

## 14. Left to the builder

Component breakdown, server function shapes, caching details beyond §7, CI,
and anything marked *builder's call* above.
