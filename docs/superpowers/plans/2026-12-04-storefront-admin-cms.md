# Kidloo Storefront, WhatsApp Checkout & Admin CMS — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the Lovable-generated Kidloo storefront into a Spanish, USD, database-backed shop with WhatsApp checkout and an Apple-style admin CMS, deployable to Vercel.

**Architecture:** One TanStack Start app. Server code (`src/server/**`, `*.server.ts`) talks to MySQL via Drizzle and to storage (local disk in dev, DO Spaces in prod) and is exposed to the UI only through `createServerFn` functions in `src/server/fns/*.ts` and two server routes for local files. Pure logic shared by client and server lives in `src/shared/`. Public pages sit under a pathless `_site` layout; the admin under `/admin` with its own shell.

**Tech Stack:** TanStack Start 1.168 / React 19, Tailwind v4, shadcn/ui (existing), Drizzle ORM + drizzle-kit + mysql2, zod 4, bcryptjs, @aws-sdk/client-s3 + s3-request-presigner, @dnd-kit/sortable, react-markdown, Recharts (existing), Vitest, Docker Compose (MySQL 8), Vercel.

**Spec:** `docs/superpowers/specs/2026-12-04-marketplace-admin-cms-design.md` — read it before any task; section refs (§) below point into it.

## Global Constraints

- Money is integer **cents USD** everywhere server-side; displayed as `$72,00`, thousands `$1.250,00` (§7).
- Public UI text in **Spanish**; functional labels fixed in code, content from DB (§7 scope).
- Public look unchanged: keep existing Tailwind classes, colors, Fredoka/Nunito, `CloudEdge`/`Sun`/`SectionTitle`.
- Server-only modules end in `.server.ts` (ESLint rule in `eslint.config.js`); never import them from components.
- No secrets in the repo; env vars per §5 (`DATABASE_URL`, `DATABASE_CA_CERT`, `SESSION_SECRET`, `STORAGE_DRIVER`, `SPACES_*`, `PUBLIC_SITE_URL`). `.env.local` is git-ignored (`*.local` already in `.gitignore`).
- Order statuses exactly: `nuevo|confirmado|pagado|enviado|entregado|cancelado`. Sales = `pagado|enviado|entregado`, summed on `total_cents`.
- Orders numbered from **1001**; confirmation URL uses `public_token` (≥128-bit random), never the number; confirmation page shows **no** name/phone/cédula/address.
- Admin session cookie: name `kidloo_admin`, httpOnly, Secure (prod), SameSite=Lax, 30-day sliding; DB stores only SHA-256 of the token.
- Rate limits: `createOrder` 10/hour per IP; login 10 per 15 min per IP and per email.
- Uploads ≤ 5 MB, `image/webp|image/jpeg|image/png`, resized client-side to max 1600 px.
- Admin: system font stack, `.admin` CSS scope, accent = existing `--primary` only for primary actions/selection, OS light/dark (no toggle), 44 px touch targets < 768 px, sidebar ≥ 768 px, bottom tab bar < 768 px (§8).
- Work on branch `feature/storefront-admin-cms`. **Do not push** until the owner confirms Lovable is disconnected.
- Package manager: **npm**. Before any `npm install`, there must be no `bun.lock` (removed in Task 1).

## Review Focus

1. **Stale cart** — a product's price changes or a size sells out between add-to-cart and checkout: the order is priced from the DB and the customer is told which lines changed; nothing is silently charged differently. (Task 6 test `rejects sold-out size and reports line`, Task 6 test `uses DB price not client price`, Task 10 test.)
2. **WhatsApp number not configured** — `settings.whatsapp_number` empty: `createOrder` refuses with `STORE_NOT_CONFIGURED` *before* saving, and checkout shows "La tienda aún no tiene WhatsApp configurado". (Task 6 test.)
3. **Special characters in the message** — product names/notes with `&`, `#`, `?`, accents, emoji, newlines: the `wa.me` URL decodes to the exact message. (Task 4 test `round-trips special characters`.)
4. **Deleting something in use** — a category with products, an age group with products, or a delivery/payment method referenced by orders: deletion is refused with a clear message (methods can be deactivated instead). (Task 15 and Task 18 tests.)
5. **Venezuelan phone formats** — customers type `0414-123 4567`, `04141234567`, `+58 414 1234567`, `414 1234567`: all normalise to `584141234567` for the admin's "Abrir chat" link; garbage is rejected at checkout. (Task 4 test `normalizeVePhone`.)

---

## File Structure

```
docker-compose.yml                    MySQL 8 for dev + test DB
drizzle.config.ts                     drizzle-kit config
drizzle/                              generated migrations (+ 0001_order_autoinc.sql custom)
seed/images/{hero,age2,age4,p3,p6}.jpg
scripts/seed.ts  scripts/create-owner.ts
vite.config.ts  vitest.config.ts      rewritten without Lovable
src/shared/
  money.ts            formatMoney
  phone.ts            normalizeVePhone
  whatsapp.ts         buildOrderMessage, waLink
  checkout.ts         DeliveryFlags, requiredFieldsFor, checkoutSchema
  content.ts          contentSchemas, ContentKey, ContentValue<K>, defaultContent
  types.ts            DTOs returned by server fns (PublicProduct, SiteShell, OrderDetail…)
src/server/
  env.server.ts       typed env (zod)
  db/schema.ts        Drizzle tables
  db/client.server.ts getDb()
  storage/types.ts  storage/local.server.ts  storage/spaces.server.ts  storage/index.server.ts
  services/           *.server.ts business logic, each takes `db: Db` first
  fns/                createServerFn wrappers (public.ts, checkout.ts, admin-*.ts)
  test/               db test helpers
src/routes/
  _site.tsx + _site/* public pages; shop.tsx/about.tsx/cart.tsx/contact.tsx/products.$id.tsx → redirects
  admin/route.tsx  admin/login.tsx  admin/_authed.tsx  admin/_authed/**
  files.$.ts  api/uploads.$.ts        local-storage server routes
src/components/site/*                 existing views (adapted)
src/components/admin/*                admin UI kit
src/lib/cart.tsx                      cart context (replaces cart part of lib/shop.tsx)
```

---

## Phase 1 — Foundation

### Task 1: Remove Lovable, Vercel-ready build

**Files:**
- Modify: `vite.config.ts`, `package.json`, `src/routes/__root.tsx`, `src/start.ts`, `README.md`, `AGENTS.md`, `.gitignore`
- Delete: `.lovable/`, `bun.lock`, `bunfig.toml`, `src/lib/lovable-error-reporting.ts`, `src/server.ts`, `src/lib/error-capture.ts` (if only `server.ts` used it)
- Test: `src/test/app-routing.test.tsx` (existing)

**Interfaces:** Produces a build with `npm run dev`, `npm run build`, `npm test` working; nothing else depends on Lovable.

- [ ] **Step 1:** Delete the files above; remove `@lovable.dev/vite-tanstack-config` from `package.json`; add `@tanstack/react-start`'s Vite plugin usage explicitly.
- [ ] **Step 2:** Rewrite `vite.config.ts` with plugins in this order: `tsConfigPaths()`, `tanstackStart()`, `nitro()` (from `nitro/vite`), `viteReact()`, `tailwindcss()`. No `server.entry` override. Nitro auto-selects the `vercel` preset when `VERCEL=1`.
- [ ] **Step 3:** In `__root.tsx` remove `reportLovableError`, the `author`/`twitter:site` Lovable meta, and the Lovable comments; set `<html lang="es">`. In `start.ts` remove the Lovable/Supabase comment block (keep `errorMiddleware` + `csrfMiddleware`).
- [ ] **Step 4:** Replace `AGENTS.md` with project rules (npm, `.server.ts` convention, money in cents, Spanish UI, don't push without owner OK). Rewrite `README.md`: requirements, `docker compose up -d`, `.env.local` example, `npm run db:migrate && npm run db:seed && npm run create-owner`, `npm run dev`, Vercel deploy + env vars list. Add `.uploads/`, `.vercel/` to `.gitignore`.
- [ ] **Step 5:** `npm install` then run `npm test` → existing routing test PASS; `npm run build` → completes; `grep -ri lovable src vite.config.ts package.json` → no matches.
- [ ] **Step 6:** Commit `chore: remove Lovable tooling, standalone Vite + Nitro build`.

### Task 2: Database, schema, migrations, test harness

**Files:**
- Create: `docker-compose.yml`, `drizzle.config.ts`, `src/server/env.server.ts`, `src/server/db/schema.ts`, `src/server/db/client.server.ts`, `src/server/test/db.ts`, `drizzle/*` (generated), `drizzle/0001_order_autoinc.sql`
- Modify: `package.json` (scripts, deps), `vitest.config.ts`
- Test: `src/server/db/schema.test.ts`

**Interfaces:**
- Produces: `type Db = MySql2Database<typeof schema>`; `getDb(): Db` (singleton pool, `connectionLimit: 5`, TLS with `DATABASE_CA_CERT` when set); every table in §6 exported from `schema.ts` with camelCase TS names (`adminUsers`, `adminSessions`, `rateLimits`, `settings`, `content`, `pages`, `categories`, `ageGroups`, `products`, `productImages`, `productSizes`, `deliveryMethods`, `paymentMethods`, `orders`, `orderItems`, `orderEvents`, `reviews`, `subscribers`).
- Produces (tests): `createTestDb(): Promise<{ db: Db; reset(): Promise<void> }>` — connects to `kidloo_test`, runs migrations once, `reset()` truncates all tables.
- `env.server.ts`: `env` object parsed by zod; `STORAGE_DRIVER` default `local`.

- [ ] **Step 1:** `docker-compose.yml`: service `mysql` (image `mysql:8.4`, port 3306, root password `dev`, init script creating `kidloo` and `kidloo_test`). Add deps `drizzle-orm mysql2 bcryptjs` and dev deps `drizzle-kit tsx @types/bcryptjs`. Scripts: `db:generate`, `db:migrate`, `db:seed` (`tsx scripts/seed.ts`), `create-owner` (`tsx scripts/create-owner.ts`), `test:server` (`vitest run --project server`).
- [ ] **Step 2:** Write `schema.ts` per §6. Specifics the spec leaves open: `orders.id` = `number` (int unsigned autoincrement, exposed as order number); `orders.publicToken` char(32) unique; `content.value` and `orderEvents.data` are `json`; `settings` is a single row with `id = 1`; all `*_cents` are `int unsigned`; FKs: products→categories/ageGroups `restrict`, productImages/productSizes→products `cascade`, orderItems→orders `cascade`, orderItems→products `set null`, orders→delivery/payment methods `restrict`.
- [ ] **Step 3:** `npm run db:generate`; add custom migration `0001_order_autoinc.sql`: `ALTER TABLE orders AUTO_INCREMENT = 1001;`.
- [ ] **Step 4:** `vitest.config.ts` → two projects: `client` (jsdom, `src/**/*.test.tsx`, existing setup) and `server` (node, `src/server/**/*.test.ts` + `src/shared/**/*.test.ts`, `fileParallelism: false`).
- [ ] **Step 5: Failing test** `schema.test.ts`: `it("first order gets number 1001")` — insert a delivery method, payment method and minimal order; `expect(order.id).toBe(1001)`.
- [ ] **Step 6:** `docker compose up -d && npm run test:server` → PASS (fails before step 3's custom migration).
- [ ] **Step 7:** Commit `feat(db): MySQL schema, migrations, test harness`.

### Task 3: Storage drivers + local file routes

**Files:**
- Create: `src/server/storage/types.ts`, `local.server.ts`, `spaces.server.ts`, `index.server.ts`, `src/routes/files.$.ts`, `src/routes/api/uploads.$.ts`
- Test: `src/server/storage/local.test.ts`

**Interfaces:**
- Produces:
  ```ts
  interface StorageDriver {
    presignPut(key: string, contentType: string): Promise<{ uploadUrl: string; publicUrl: string }>;
    put(key: string, body: Uint8Array, contentType: string): Promise<string>; // returns publicUrl (seed)
    delete(key: string): Promise<void>;
  }
  getStorage(): StorageDriver
  makeUploadKey(folder: "products"|"categories"|"content"|"instagram", ext: "webp"|"jpg"|"png"): string // `${folder}/${yyyy}/${random}.${ext}`
  ```
- Local: writes to `.uploads/<key>`, `publicUrl = /files/<key>`, `uploadUrl = /api/uploads/<key>?exp=<unix>&sig=<hmac>` (HMAC-SHA256 over `key|exp|contentType` with `SESSION_SECRET`, 10-min expiry). `getStorage()` throws if `STORAGE_DRIVER=local` and `process.env.VERCEL` is set.
- Spaces: `S3Client` with `SPACES_ENDPOINT`, `forcePathStyle: false`; `presignPut` with `ACL: public-read`, `ContentType`, 10-min expiry; `publicUrl = ${SPACES_CDN_URL}/${key}`.

- [ ] **Step 1: Failing tests** `local.test.ts`: `presign then verify accepts matching signature`, `rejects expired or tampered signature`, `rejects key with ".."`, `put writes file and delete removes it`.
- [ ] **Step 2:** Run `npm run test:server -- storage` → FAIL.
- [ ] **Step 3:** Implement drivers; export `verifyLocalUpload(key, exp, sig, contentType): boolean` from `local.server.ts` for the route.
- [ ] **Step 4:** Server routes (file routes with `server.handlers`): `files.$.ts` GET streams `.uploads/<_splat>` with content-type by extension, 404 otherwise, only when driver is local; `api/uploads.$.ts` PUT verifies signature, enforces ≤ 5 MB and allowed types, writes file, returns 204.
- [ ] **Step 5:** Tests PASS. Commit `feat(storage): local and Spaces drivers`.

### Task 4: Shared pure logic — money, phone, WhatsApp, checkout rules, content schemas

**Files:**
- Create: `src/shared/money.ts`, `phone.ts`, `whatsapp.ts`, `checkout.ts`, `content.ts`, `types.ts`
- Test: `src/shared/money.test.ts`, `phone.test.ts`, `whatsapp.test.ts`, `checkout.test.ts`, `content.test.ts`

**Interfaces (Produces):**
```ts
formatMoney(cents: number): string                 // 7200 → "$72,00"; 125000 → "$1.250,00"
normalizeVePhone(input: string): string | null     // → "584141234567" or null
type DeliveryFlags = { asksLocation: boolean; asksAddress: boolean; asksIdNumber: boolean; asksAgencyOffice: boolean }
type CheckoutField = "state"|"city"|"address"|"reference"|"idNumber"|"agencyOffice"
requiredFieldsFor(f: DeliveryFlags): CheckoutField[] // reference is optional, never required
type CheckoutInput = z.infer<typeof checkoutSchema>
checkoutSchema: zod object { name, phone, deliveryMethodId, paymentMethodId, state?, city?, address?, reference?, idNumber?, agencyOffice?, note?, website? (honeypot), lines: {productId, size, qty}[] (1..50 lines, qty 1..20) }
type OrderForMessage = { number: number; storeName: string; intro: string; items: {name: string; size: string; qty: number; lineTotalCents: number}[]; subtotalCents: number; shippingCents: number | null; totalCents: number; customer: {...checkout fields}; deliveryName: string; paymentName: string; paymentInstructions: string; note?: string }
buildOrderMessage(o: OrderForMessage): string
waLink(phoneDigits: string, text: string): string  // `https://wa.me/${digits}?text=${encodeURIComponent(text)}`
contentSchemas: { [K in ContentKey]: ZodType }     // keys exactly as §6 content list
type ContentValue<K extends ContentKey>
defaultContent: { [K in ContentKey]: ContentValue<K> } // Spanish translation of today's hard-coded copy
```
`types.ts` holds `OrderStatus` (the 6 statuses as a union + `ORDER_STATUSES` array), `AdminUser` ({id,email,name,isOwner}) and DTOs later tasks return: `SiteShell` (settings public fields, content map, categories, ageGroups, reviews, active deliveryMethods with flags/cost, active paymentMethods with instructions), `PublicProduct`, `PublicProductDetail`, `OrderSummaryPublic`, `AdminOrderListItem`, `AdminOrderDetail`, `AdminProduct`.

- [ ] **Step 1: Failing tests:**
  - money: `7200→"$72,00"`, `125000→"$1.250,00"`, `0→"$0,00"`, `5→"$0,05"`.
  - phone `normalizeVePhone`: `"0414-123 4567"`, `"04141234567"`, `"+58 414 1234567"`, `"414 1234567"` → `"584141234567"`; `"12345"` and `"hola"` → `null`.
  - whatsapp: snapshot of the §7 example message (exact lines, `Envío: a convenir` when `shippingCents === null`, `Nota:` line omitted when no note, location/agency/cédula only when present, payment instructions appended after `Pago:`); `round-trips special characters`: name `"Body & Co #1? ñ 🧸"` with note containing `\n` → `decodeURIComponent(new URL(waLink(...)).searchParams.get("text"))` equals the built message.
  - checkout: `requiredFieldsFor` for pickup → `[]`; local delivery → `["state","city","address"]`; agency → `["state","city","idNumber","agencyOffice"]`.
  - content: every `defaultContent[k]` parses with `contentSchemas[k]`.
- [ ] **Step 2:** Run `npm run test:server -- shared` → FAIL.
- [ ] **Step 3:** Implement. Message format — fixed copy (spec §7):
  ```
  🧸 Nuevo pedido #{number} — {storeName}
  {intro?}
  {qty}× {name} ({size}) — {money}
  Subtotal: {money} · Envío: {money | "a convenir"}
  Total: {money}
  Nombre: {name} · {phone}
  Entrega: {deliveryName}[ — {state}, {city}][ · Dirección: {address}][ ({reference})][ · Oficina: {agencyOffice}][ · C.I. {idNumber}]
  Pago: {paymentName}
  [{paymentInstructions}]
  [Nota: {note}]
  ```
- [ ] **Step 4:** Tests PASS. Commit `feat(shared): money, phone, WhatsApp message, checkout rules, content schemas`.

### Task 5: Seed + create-owner scripts

**Files:**
- Create: `scripts/seed.ts`, `scripts/create-owner.ts`, `src/server/services/seed-data.ts`, `seed/images/*.jpg`
- Delete: `src/assets/*.asset.json`
- Test: `src/server/services/seed.test.ts`

**Interfaces:**
- Consumes: `getDb`, `getStorage().put`, `defaultContent`.
- Produces: `seed(db: Db, storage: StorageDriver): Promise<void>` (idempotent: skips if `settings` row exists); `createOrResetOwner(db, email, name, password): Promise<void>`.

- [ ] **Step 1:** Obtain the 5 images. Try the published Lovable URL from the owner (`<published-site>/__l5e/assets-v1/<asset_id>/<filename>` from each `.asset.json`); if not available, **stop and ask the owner** for the files. Save as `seed/images/{hero,age2,age4,p3,p6}.jpg`.
- [ ] **Step 2:** `seed-data.ts`: Spanish versions of the 8 products (same slugs translated, prices ×100, compare-at for snowsuit 6000 and pinafore 5000), 6 categories (Bodies, Enterizos, Abrigos, Tejidos, Conjuntos, Mantas), 4 age groups (0-6 meses, 6-12 meses, 1-3 años, 3-5 años), sizes per product (`0-6M,6-12M` for baby items; `1-2A,2-3A,3-4A,4-5A` for kids), 3 reviews, 5 pages, delivery methods: Retiro en tienda (cost 0, no flags), Delivery local (cost null, location+address), Envío nacional MRW/Zoom/Tealca (cost null, location+idNumber+agencyOffice); payment methods Pago Móvil, Zelle, Efectivo USD with placeholder instructions; settings with `storeName: "Kidloo"`, empty `whatsappNumber`.
- [ ] **Step 3: Failing test** `seed.test.ts`: after `seed()` → 8 products each with ≥1 image and ≥1 size, `content` has every `ContentKey`, running `seed()` twice keeps 8 products.
- [ ] **Step 4:** Implement; `create-owner.ts` reads `--email --name` and prompts for password (min 10 chars), bcrypt cost 12.
- [ ] **Step 5:** PASS; run `npm run db:migrate && npm run db:seed` against dev DB. Commit `feat: seed data and owner script`.

## Phase 2 — Orders & public storefront

### Task 6: Catalog read services + order service

**Files:**
- Create: `src/server/services/catalog.server.ts`, `orders.server.ts`, `rate-limit.server.ts`, `settings.server.ts`
- Test: `src/server/services/orders.test.ts`, `rate-limit.test.ts`

**Interfaces (Produces):**
```ts
getSiteShell(db): Promise<SiteShell>                    // shape defined in shared/types.ts (Task 4)
listPublicProducts(db, f: { category?: string; age?: string; sort?: "low"|"high"; tab?: "new"|"sale"; featured?: boolean }): Promise<PublicProduct[]>
getPublicProduct(db, slug): Promise<PublicProductDetail | null>
getCartProducts(db, ids: number[]): Promise<PublicProductDetail[]>
hitRateLimit(db, key: string, limit: number, windowSec: number): Promise<boolean> // true = allowed
createOrder(db, input: CheckoutInput, ip: string): Promise<
  | { ok: true; number: number; token: string; whatsappUrl: string }
  | { ok: false; code: "RATE_LIMITED"|"STORE_NOT_CONFIGURED"|"INVALID"|"LINES_CHANGED"; fields?: CheckoutField[]; lines?: { productId: number; size: string; reason: "gone"|"sold_out" }[] }>
getOrderByToken(db, token): Promise<OrderSummaryPublic | null> // no PII
```
`createOrder`: honeypot (`website`) filled → `{ok:false, code:"INVALID"}`, nothing saved. Runs in one transaction: re-price from DB, snapshot names/costs, insert order + items, build message with `buildOrderMessage`, store `whatsappText`, `publicToken = randomBytes(16).hex`.

- [ ] **Step 1: Failing tests** (`orders.test.ts`, seeded DB with WhatsApp number set):
  - `uses DB price not client price` (input has no price; total equals DB price × qty).
  - `rejects sold-out size and reports line` → `LINES_CHANGED` with `reason:"sold_out"`; inactive/archived product → `reason:"gone"`; nothing inserted.
  - `requires fields for the delivery method` → `INVALID` with `fields` = missing ones.
  - `refuses when WhatsApp number is empty` → `STORE_NOT_CONFIGURED`, zero orders.
  - `null delivery cost gives shippingCents null and total = subtotal`.
  - `snapshots names so renaming product later does not change order`.
  - `getOrderByToken has no customer PII` (`expect(Object.keys(result)).not.toContain("customerPhone")` etc.).
  - `rate limit: 11th order in an hour from same IP → RATE_LIMITED`.
  - rate-limit.test: window rollover allows again.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Commit `feat(orders): catalog reads and order creation`.

### Task 7: Public server functions

**Files:**
- Create: `src/server/fns/public.ts`, `src/server/fns/checkout.ts`, `src/server/request.server.ts`

**Interfaces:**
- Produces (all `createServerFn({ method: "GET" })` unless noted, zod `inputValidator`): `fetchSiteShell()`, `fetchProducts(filters)`, `fetchProduct({ slug })`, `fetchCartProducts({ ids })`, `fetchOrder({ token })`, `submitOrder(CheckoutInput)` (POST), `subscribe({ email })` (POST, rate-limited 5/hour/IP).
- `request.server.ts`: `clientIp(): string` from `x-real-ip` → first of `x-forwarded-for` → `"0.0.0.0"` using `getRequestHeader` from `@tanstack/react-start/server`.
- Query keys: export `qk = { shell: ["shell"], products: (f) => ["products", f], product: (slug) => ["product", slug], order: (t) => ["order", t] }` from `public.ts`; default `staleTime: 60_000` set on the `QueryClient` in `src/router.tsx`.

- [ ] **Step 1:** Implement (thin wrappers; no logic beyond calling services).
- [ ] **Step 2:** Verify: `npm run dev`, then in browser console or a scratch route, `fetchSiteShell()` returns seeded store name; `npm run build` passes.
- [ ] **Step 3:** Commit `feat: public server functions`.

### Task 8: Public layout, routes, redirects, cart context

**Files:**
- Create: `src/routes/_site.tsx`, `src/lib/cart.tsx`
- Move & rename: `index.tsx → _site/index.tsx`, `shop.tsx → _site/tienda.tsx`, `products.$id.tsx → _site/productos.$slug.tsx`, `cart.tsx → _site/carrito.tsx`, `checkout.tsx → _site/checkout.tsx`, `about.tsx → _site/nosotros.tsx`, `contact.tsx → _site/contacto.tsx`; create `_site/pedido.$token.tsx`, `_site/p.$slug.tsx`
- Create redirect routes: `shop.tsx`, `about.tsx`, `cart.tsx`, `contact.tsx` (→ Spanish path, preserving search), `products.$id.tsx` (→ `/productos/$id`)
- Modify: `src/routes/__root.tsx` (remove Header/Footer/CartProvider), `src/components/site/Layout.tsx`, `ProductCard.tsx`
- Delete: `src/lib/shop.tsx`
- Test: `src/lib/cart.test.tsx`, `src/test/app-routing.test.tsx`

**Interfaces:**
- `_site.tsx` loader: `queryClient.ensureQueryData({ queryKey: qk.shell, queryFn: fetchSiteShell })`; renders `CartProvider` + `Header` + `<Outlet/>` + `Footer`. Export `useSiteShell(): SiteShell`.
- Cart:
  ```ts
  type CartLine = { productId: number; size: string; qty: number }
  useCart(): { lines: CartLine[]; count: number; add(productId, size, qty?): void; setQty(productId, size, qty): void; remove(productId, size): void; clear(): void }
  ```
  localStorage key `kidloo-cart-v2`; malformed JSON or old key ignored; all storage access in try/catch.
- Header/Footer read logo/name, nav (fixed Spanish: Inicio, Tienda, Nosotros, Contacto), contact data, social links and footer columns from `useSiteShell()`.

- [ ] **Step 1: Failing tests:** `cart.test.tsx` — `add merges same product+size`, `setQty 0 removes`, `survives malformed localStorage`; routing test — `/tienda`, `/productos/x`, `/pedido/abc`, `/admin/login` match non-root routes; `/shop?category=x` redirects to `/tienda?category=x`.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Commit `feat(site): Spanish routes, site layout from DB, cart v2`.

### Task 9: Home, shop, product, About, contact, CMS pages on live data

**Files:**
- Modify: `_site/index.tsx`, `_site/tienda.tsx`, `_site/productos.$slug.tsx`, `_site/nosotros.tsx`, `_site/contacto.tsx`, `_site/p.$slug.tsx`, `src/components/site/ProductCard.tsx`
- Create: `src/components/site/InstagramBlock.tsx`, `src/components/site/Markdown.tsx` (react-markdown, no raw HTML)
- Test: `src/components/site/ProductCard.test.tsx`

**Interfaces:** Consumes `fetchProducts`, `fetchProduct`, `useSiteShell`, `contentSchemas` types, `formatMoney`.

- [ ] **Step 1:** Home: render each §6 `home.*` section from content, skipping `visible: false`; featured tabs Todos/Nuevos/Ofertas; reviews carousel from shell (`reviews` included in `SiteShell`); trust badge icon picked from a fixed map `{truck, shield, return, support, heart, star}` → lucide icons; blog section replaced by `InstagramBlock`; newsletter calls `subscribe`.
- [ ] **Step 2:** Tienda: filters by category/age **slug** in search params, sort low/high, header from `shop.header`. Product page: gallery (thumbnails), sizes from product (sold-out disabled with "Agotado" label), compare-at price, "Agotado" badge when all sizes sold out, add-to-cart disabled then; `head()` uses product name + store name. Nosotros from `pages` slug `nosotros`; `/p/$slug` → 404 when missing or not visible. Contacto: contact details + "Escríbenos por WhatsApp" button (`waLink(settings.whatsappNumber, "Hola 👋")`), hidden when number empty.
- [ ] **Step 3: Test** `ProductCard.test.tsx`: shows `$48,00` and struck `$60,00`; shows "Agotado" and disables the add button when `soldOut`.
- [ ] **Step 4:** PASS; manual: `npm run dev`, compare `/` against `main` side by side — same layout, Spanish copy.
- [ ] **Step 5:** Commit `feat(site): pages render from CMS data`.

### Task 10: Cart page, checkout, confirmation

**Files:**
- Modify: `_site/carrito.tsx`, `_site/checkout.tsx`
- Create: `_site/pedido.$token.tsx`, `src/components/site/checkout/DeliveryFields.tsx`
- Test: `src/components/site/checkout/DeliveryFields.test.tsx`, `src/routes/_site/checkout.test.tsx`

**Interfaces:** Consumes `useCart`, `fetchCartProducts`, `submitOrder`, `fetchOrder`, `requiredFieldsFor`, `checkoutSchema`. Delivery/payment methods come from `useSiteShell()`.

- [ ] **Step 1: Failing tests:**
  - `DeliveryFields` shows only fields from `requiredFieldsFor` (+ optional reference when `asksAddress`).
  - checkout: on `LINES_CHANGED` response the affected lines are marked and a message "Algunos productos cambiaron…" shown; on `STORE_NOT_CONFIGURED` shows "La tienda aún no tiene WhatsApp configurado"; on `ok` calls `cart.clear()` and navigates `window.location.href = whatsappUrl` (mock).
- [ ] **Step 2:** Implement. Carrito: lines refreshed via `fetchCartProducts`; missing/sold-out lines flagged and excluded from totals; shipping text "Se calcula al elegir la entrega"; heading from `cart.header`. Checkout: steps per §7, delivery/payment as radio cards (cost or "a convenir"), phone validated with `normalizeVePhone`, hidden honeypot `website`, button "Enviar pedido por WhatsApp" (disabled while submitting). Before redirecting, `router.navigate({ to: "/pedido/$token" , replace: true })` is pushed so Back lands on the confirmation. Before navigating away, store `whatsappUrl` in `sessionStorage` under `kidloo-wa-<token>`. Confirmation: number, items, totals, payment instructions, heading from `order_confirmation`, and "Abrir WhatsApp de nuevo" using the stored URL; when absent (other device/tab), the button opens `waLink(storeNumber, "Hola, les escribo por mi pedido #<number>")`. `fetchOrder` never returns PII or the message.
- [ ] **Step 3:** PASS; manual on a phone (or devtools mobile): full flow opens WhatsApp with the §7 message.
- [ ] **Step 4:** Commit `feat(checkout): WhatsApp checkout and order confirmation`.

## Phase 3 — Admin

### Task 11: Admin auth

**Files:**
- Create: `src/server/services/auth.server.ts`, `src/server/fns/admin-auth.ts`, `src/server/fns/admin-middleware.ts`, `src/routes/admin/route.tsx`, `src/routes/admin/login.tsx`, `src/routes/admin/_authed.tsx`
- Test: `src/server/services/auth.test.ts`

**Interfaces (Produces):**
```ts
login(db, email, password, ip): Promise<{ ok: true; token: string } | { ok: false; code: "INVALID"|"RATE_LIMITED" }>
getSessionUser(db, token): Promise<AdminUser | null> // slides expiry when < 29 days left
logout(db, token): Promise<void>
changePassword(db, userId, current, next): Promise<boolean>
adminMiddleware  // createMiddleware({ type: "function" }).server(...) → context { admin: AdminUser }; throws 401 Response when no/expired session
ownerMiddleware  // extends adminMiddleware; 403 unless admin.isOwner
loginFn(POST {email,password}), logoutFn(POST), getAdminFn(GET) → AdminUser | null
```
Cookie via `setCookie/getCookie/deleteCookie` from `@tanstack/react-start/server`.

- [ ] **Step 1: Failing tests:** `wrong password → INVALID`, `inactive user → INVALID`, `11th attempt in 15 min → RATE_LIMITED`, `session token stored hashed` (row's `tokenHash !== token`), `expired session → null`, `logout revokes`.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Routes: `admin/route.tsx` wraps children in `<div className="admin">` + `<Toaster/>`; `login.tsx` (Apple-style centered card, email + password, error "Correo o contraseña incorrectos"); `_authed.tsx` `beforeLoad` calls `getAdminFn`, redirects to `/admin/login?next=…` when null, provides `admin` in route context. Client: a global query/mutation error handler redirects to login on 401.
- [ ] **Step 4:** Manual: create owner, log in/out. Commit `feat(admin): authentication`.

### Task 12: Admin shell + UI kit (Apple HIG)

**Files:**
- Modify: `src/styles.css` (append `.admin` token block, light + `@media (prefers-color-scheme: dark)`)
- Create: `src/components/admin/AdminShell.tsx`, `Sidebar.tsx`, `TabBar.tsx`, `PageHeader.tsx`, `GroupedSection.tsx`, `FormRow.tsx`, `SaveBar.tsx`, `StatusPill.tsx`, `SortableList.tsx`, `ImageUploader.tsx`, `ConfirmDialog.tsx`, `EmptyState.tsx`, `src/components/admin/image.ts`, `src/server/fns/admin-uploads.ts`
- Create: `src/routes/admin/_authed/sitio/index.tsx`, `src/routes/admin/_authed/ajustes/index.tsx` (phone sub-lists)
- Test: `src/components/admin/SaveBar.test.tsx`, `StatusPill.test.tsx`, `image.test.ts`

**Interfaces (Produces):**
- `AdminShell` — sidebar ≥ 768 px (collapsible, state in localStorage, groups Tienda/Sitio/Ajustes per §8, badge on Pedidos from `countNewOrders`), bottom `TabBar` < 768 px (Resumen, Pedidos, Productos, Sitio, Ajustes).
- `SaveBar({ dirty, saving, onSave, onDiscard })` — sticky, visible only when `dirty`; also registers a `useBlocker` leave guard.
- `StatusPill({ status })` — text label + color; map in `src/components/admin/status.ts` (`STATUS_LABEL`, `STATUS_TONE`).
- `SortableList<T>({ items, getId, onReorder, renderItem })` — @dnd-kit/sortable, keyboard accessible.
- `ImageUploader({ folder, value: {url,key}[], max?, onChange })` — uses `resizeImage(file, 1600): Promise<{ blob: Blob; ext: "webp"|"jpg" }>` (WebP, JPEG fallback when `canvas.toBlob` yields non-webp) then `presignUpload({ folder, contentType, size })` (POST, adminMiddleware, rejects > 5 MB / bad type) then `fetch(uploadUrl, { method: "PUT" })`.
- `deleteUploads({ keys })` server fn (best-effort `storage.delete`).
- Tokens: `--admin-bg`, `--admin-grouped`, `--admin-separator`, `--admin-label`, `--admin-secondary-label`, accent `--primary`; font stack per §8; radius 10–12 px; `backdrop-filter: saturate(180%) blur(20px)` only on sidebar/toolbar/tabbar, disabled under `prefers-reduced-transparency`.

- [ ] **Step 1: Failing tests:** SaveBar hidden when not dirty, calls `onSave`; StatusPill renders "Pagado" text for `pagado`; `resizeImage` keeps aspect ratio and caps longest side at 1600 (mock canvas).
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** Accessibility check in devtools: tab through shell (visible focus), icon buttons have `aria-label`, contrast of `--admin-secondary-label` on `--admin-grouped` ≥ 4.5:1 in both modes (write the computed ratio in the commit message).
- [ ] **Step 4:** Commit `feat(admin): shell and UI kit`.

### Task 13: Pedidos (orders list, detail, status, editing)

**Files:**
- Create: `src/server/services/admin-orders.server.ts`, `src/server/fns/admin-orders.ts`, `src/routes/admin/_authed/pedidos/index.tsx`, `src/routes/admin/_authed/pedidos/$number.tsx`
- Test: `src/server/services/admin-orders.test.ts`

**Interfaces (Produces):**
```ts
listOrders(db, f: { q?: string; status?: OrderStatus; page?: number }): Promise<{ items: AdminOrderListItem[]; total: number }> // 30/page, newest first; q matches number, name, phone digits
getOrder(db, number): Promise<AdminOrderDetail | null>   // includes events
setStatus(db, number, to: OrderStatus, adminId): Promise<void>
updateOrder(db, number, patch: { shippingCents?: number | null; items?: { id: number; qty: number }[]; removeItemIds?: number[]; internalNote?: string }, adminId): Promise<AdminOrderDetail>
countNewOrders(db): Promise<number>
```
`updateOrder` recomputes `subtotal/total`, refuses to remove the last item, logs one `order_events` row per changed aspect with before/after.

- [ ] **Step 1: Failing tests:** `any status can move to any other and logs event`; `setting shipping recomputes total`; `qty change recomputes line and totals`; `cannot remove last item`; `search by phone digits "4141234567" finds "0414-123 4567" order`; `whatsappText unchanged after edits`.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** UI: list with search field + segmented status filter (Todos + 6 statuses); ≥ 1024 px split view (list | detail) via nested route, < 1024 px detail as full page with back. Detail: items (editable qty/remove in edit mode), totals, shipping input (enabled always; shows "a convenir" placeholder), customer + delivery data, status menu (confirm dialog for `cancelado`), internal note, buttons "Abrir chat" (`waLink(normalizeVePhone(phone), "")`) and "Copiar mensaje", events timeline.
- [ ] **Step 4:** Commit `feat(admin): orders`.

### Task 14: Resumen (dashboard)

**Files:**
- Create: `src/server/services/admin-stats.server.ts`, `src/server/fns/admin-stats.ts`, `src/routes/admin/_authed/index.tsx`, `src/components/admin/KpiTile.tsx`, `SalesChart.tsx`
- Test: `src/server/services/admin-stats.test.ts`

**Interfaces:** `getDashboard(db, now: Date): Promise<{ newOrders: number; toConfirm: number; monthSalesCents: number; avgTicketCents: number; daily: { date: string; totalCents: number }[] /* 30 days, zero-filled, America/Caracas */; bestSellers: { name: string; qty: number }[] /* top 5, sales statuses, last 30 days */; latest: AdminOrderListItem[] /* 5 */ }>`. `toConfirm` = status `nuevo` older than 24 h.

- [ ] **Step 1: Failing tests:** `cancelled and nuevo orders excluded from sales`; `month sales includes shipping`; `daily has 30 zero-filled entries in Caracas time` (order at 2026-12-04T03:30Z counts on 2026-12-03).
- [ ] **Step 2:** FAIL → implement → PASS. UI: 4 KPI tiles, bar chart (Recharts, single accent color, labelled axes, `aria-label` summary), best sellers list, latest orders list linking to detail. Read the `dataviz` skill before building the chart.
- [ ] **Step 3:** Commit `feat(admin): dashboard`.

### Task 15: Productos + Categorías y edades

**Files:**
- Create: `src/server/services/admin-catalog.server.ts`, `src/server/fns/admin-catalog.ts`, `src/routes/admin/_authed/productos/index.tsx`, `productos/$id.tsx` (`$id` = number or `nuevo`), `src/routes/admin/_authed/catalogo.tsx`
- Test: `src/server/services/admin-catalog.test.ts`

**Interfaces (Produces):**
```ts
listAdminProducts(db, f: { q?: string; categoryId?: number; includeArchived?: boolean }): Promise<AdminProduct[]>
getAdminProduct(db, id): Promise<AdminProduct | null>
saveProduct(db, input: ProductInput /* zod: name, slug (auto from name, unique), description, priceCents>0, compareAtCents?>priceCents, categoryId, ageGroupId, isActive, isFeatured, isNew, images[{url,key,alt}] 0..10, sizes[{label,soldOut}] ≥1 */): Promise<AdminProduct>
archiveProduct(db, id), reorderProducts(db, ids: number[])
saveCategory/saveAgeGroup(db, input), reorderCategories/reorderAgeGroups(db, ids)
deleteCategory(db, id) / deleteAgeGroup(db, id): Promise<{ ok: true } | { ok: false; code: "IN_USE"; count: number }>
```
`saveProduct` replaces images/sizes in a transaction and calls `storage.delete` (best effort) for removed image keys.

- [ ] **Step 1: Failing tests:** `slug auto-generated and de-duplicated` ("Suéter menta" ×2 → `sueter-menta`, `sueter-menta-2`); `compareAt must exceed price`; `at least one size required`; `archived product hidden from public list but kept in orders`; `deleting category with products → IN_USE with count`; `reorder persists sort_order`.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** UI per §8: list (thumbnail, name, price, chips Publicado/Borrador/Agotado, search, category filter, drag reorder); editor grouped sections Información, Precio, Fotos (`ImageUploader`, folder `products`, max 10, alt text), Tallas (`SortableList` with sold-out toggles), Organización, Visibilidad; `SaveBar`; "Archivar" with `ConfirmDialog`. Catálogo page: two `SortableList`s with name + image + active toggle; delete shows IN_USE message "Esta categoría tiene N productos".
- [ ] **Step 4:** Commit `feat(admin): products, categories and age groups`.

### Task 16: Sitio — Inicio, Páginas, Reseñas, Instagram, Pie de página

**Files:**
- Create: `src/server/services/admin-content.server.ts`, `src/server/fns/admin-content.ts`, routes `src/routes/admin/_authed/sitio/{inicio,resenas,instagram,pie}.tsx`, `sitio/paginas/index.tsx`, `sitio/paginas/$slug.tsx`, `src/components/admin/content-forms/*.tsx` (one form per home section)
- Test: `src/server/services/admin-content.test.ts`

**Interfaces (Produces):**
```ts
getContent<K extends ContentKey>(db, key: K): Promise<ContentValue<K>>
saveContent<K extends ContentKey>(db, key: K, value: unknown): Promise<ContentValue<K>> // parsed with contentSchemas[key]; throws INVALID with zod issues
listPages(db), getPage(db, slug), savePage(db, input), deletePage(db, slug) // "nosotros" cannot be deleted
listReviews(db), saveReview(db, input), deleteReview(db, id), reorderReviews(db, ids)
```

- [ ] **Step 1: Failing tests:** `saveContent rejects value not matching schema`; `saveContent round-trips home.hero`; `cannot delete nosotros page`; `page slug unique`.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** UI: Inicio = one `GroupedSection` per home section in page order, each with Visible toggle, its fields (images via `ImageUploader` folder `content`), brand list and trust badges as `SortableList`, "Ver página" link; one `SaveBar` for the whole page. Páginas: list + editor (title, slug, image, visible, Markdown textarea with Editar/Vista previa tabs using `Markdown`). Reseñas/Instagram (6 images, folder `instagram`)/Pie (tagline, link columns with page-or-URL picker, copyright).
- [ ] **Step 4:** Commit `feat(admin): site content editing`.

### Task 17: Ajustes — General, WhatsApp, Usuarios, Suscriptores

**Files:**
- Create: `src/server/services/admin-settings.server.ts`, `admin-users.server.ts`, `src/server/fns/admin-settings.ts`, `admin-users.ts`, routes `src/routes/admin/_authed/ajustes/{general,whatsapp,usuarios,suscriptores,cuenta}.tsx`
- Test: `src/server/services/admin-settings.test.ts`, `admin-users.test.ts`

**Interfaces (Produces):**
```ts
getSettings(db), saveSettings(db, patch: SettingsInput) // whatsappNumber must match /^58\d{10}$/ or be empty; URLs validated
listAdmins(db), createAdmin(db, {email,name,password}), setAdminActive(db, id, active) // owner-only fns via ownerMiddleware; owner cannot deactivate self
listSubscribers(db), subscribersCsv(db): Promise<string>
```

- [ ] **Step 1: Failing tests:** `rejects whatsapp "04141234567"` (must be normalized first — UI normalizes with `normalizeVePhone` before save); `accepts "584141234567"`; `owner cannot deactivate self`; `deactivated admin's sessions revoked`; `CSV has header and escapes commas`.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** UI: General (store name, logo upload, contact, socials, SEO defaults and headings for `shop.header`/`cart.header`/`order_confirmation` — `seo` and these three save via `saveContent`), WhatsApp (number with live normalization + "Probar" link, message intro), Usuarios (owner only; hidden from nav for others), Suscriptores (list + "Exportar CSV" download), Cuenta (change own password).
- [ ] **Step 4:** Commit `feat(admin): settings, users, subscribers`.

### Task 18: Ajustes — Entrega y Pago

**Files:**
- Create: `src/server/services/admin-methods.server.ts`, `src/server/fns/admin-methods.ts`, routes `src/routes/admin/_authed/ajustes/{entrega,pago}.tsx`
- Test: `src/server/services/admin-methods.test.ts`

**Interfaces (Produces):** `listDeliveryMethods(db)`, `saveDeliveryMethod(db, input /* name, description, costCents|null, 4 flags, active */)`, `deleteDeliveryMethod(db, id): Promise<{ok:true}|{ok:false;code:"IN_USE"}>`, `reorderDeliveryMethods(db, ids)`; same four for payment methods (`name, instructions, active`).

- [ ] **Step 1: Failing tests:** `delete method used by an order → IN_USE`; `deactivated method not in SiteShell`; `cost null round-trips as "a convenir"`.
- [ ] **Step 2:** FAIL → implement → PASS.
- [ ] **Step 3:** UI: `SortableList` of methods; editor sheet with name, description/instructions, cost (empty = "a convenir"), flag toggles with plain labels ("Pedir dirección", "Pedir cédula", "Pedir oficina de agencia", "Pedir estado y ciudad"), active toggle; IN_USE delete offers "Desactivar" instead.
- [ ] **Step 4:** Commit `feat(admin): delivery and payment methods`.

## Phase 4 — Ship

### Task 19: Full verification, design review, production setup docs

**Files:**
- Modify: `README.md` (production checklist)
- Create: `docs/deploy.md`

- [ ] **Step 1:** `npm run lint && npm test && npm run test:server && npm run build` → all pass (paste output summary in the PR).
- [ ] **Step 2:** Manual end-to-end on phone width and desktop: seed → set WhatsApp number → buy 2 products with each delivery method → WhatsApp opens with correct message → order appears in admin with badge → edit shipping → mark pagado → dashboard sales update → edit hero text and a product price → public site reflects within 60 s.
- [ ] **Step 3:** Run an Apple-design review (`apple-design` skill) on admin screenshots (Resumen, Pedidos list/detail, Producto editor, Inicio, phone tab bar) in light and dark; fix Critical/High findings.
- [ ] **Step 4:** `docs/deploy.md`: create DB user `kidloo_app` (SELECT/INSERT/UPDATE/DELETE on `kidloo`) and `kidloo_migrate`; require TLS and download CA cert; Spaces CORS JSON (PUT/GET from production domain + `http://localhost:3000`); Vercel env vars (Production only, Preview left unset); `DATABASE_URL=… npm run db:migrate`, `STORAGE_DRIVER=spaces npm run db:seed`, `npm run create-owner`; reminder to disconnect Lovable before the first push.
- [ ] **Step 5:** Commit `docs: deployment guide`. Then use superpowers:finishing-a-development-branch (no push until owner confirms Lovable is disconnected).
