# Deploying Kidloo

Production = **Vercel** (the app) + **DigitalOcean Managed MySQL 8** + **DigitalOcean Spaces**.

> **Before the first push:** disconnect this GitHub repository from the Lovable project
> (Lovable → Project settings → GitHub → Disconnect). Otherwise the commits that removed
> Lovable sync back into Lovable's editor.

## 1. MySQL (DigitalOcean)

Vercel functions have no fixed IP, so the cluster can't be limited to Vercel through
"Trusted sources". Protect it with TLS, least-privilege users and strong passwords instead.

1. In the cluster, create a database `kidloo`.
2. Create two users (Users & Databases tab), each with a long random password:
   - `kidloo_migrate` — used only to run migrations from your machine or CI.
   - `kidloo_app` — used by the app.
3. Restrict `kidloo_app` (connect as `doadmin` with any MySQL client):

   ```sql
   REVOKE ALL PRIVILEGES, GRANT OPTION FROM 'kidloo_app'@'%';
   GRANT SELECT, INSERT, UPDATE, DELETE ON kidloo.* TO 'kidloo_app'@'%';
   GRANT ALL PRIVILEGES ON kidloo.* TO 'kidloo_migrate'@'%';
   FLUSH PRIVILEGES;
   ```

4. Download the cluster's **CA certificate** (Overview → Connection details → Download CA certificate).
   Its PEM contents go in `DATABASE_CA_CERT`; with it set, the app requires TLS and verifies the server.
5. Check the cluster's connection limit (it depends on the node size). Each Vercel function
   instance opens at most 5 connections (`src/server/db/client.server.ts`).

## 2. Spaces (DigitalOcean)

1. Use the existing bucket (or create one) with **CDN enabled**. Note the region endpoint,
   e.g. `https://nyc3.digitaloceanspaces.com`, and the CDN URL, e.g.
   `https://<bucket>.nyc3.cdn.digitaloceanspaces.com`.
2. Create a Spaces access key limited to this bucket.
3. Bucket → Settings → **CORS**: allow the browser to upload directly:

   | Origin | Methods | Headers | Max age |
   | --- | --- | --- | --- |
   | `https://<your-domain>` | `PUT`, `GET` | `*` | 3000 |
   | `http://localhost:3000` | `PUT`, `GET` | `*` | 3000 |

   (Same rule via the API: `AllowedOrigins`, `AllowedMethods: ["PUT","GET"]`, `AllowedHeaders: ["*"]`.)

## 3. Migrate and seed (from your machine)

```sh
DATABASE_URL="mysql://kidloo_migrate:<pw>@<host>:25060/kidloo" \
DATABASE_CA_CERT="$(cat ca-certificate.crt)" \
npm run db:migrate

DATABASE_URL="mysql://kidloo_migrate:<pw>@<host>:25060/kidloo" \
DATABASE_CA_CERT="$(cat ca-certificate.crt)" \
STORAGE_DRIVER=spaces SESSION_SECRET=unused-but-required-0000 \
SPACES_ENDPOINT=... SPACES_REGION=... SPACES_BUCKET=... SPACES_KEY=... SPACES_SECRET=... SPACES_CDN_URL=... \
npm run db:seed

DATABASE_URL="mysql://kidloo_migrate:<pw>@<host>:25060/kidloo" \
DATABASE_CA_CERT="$(cat ca-certificate.crt)" \
npm run create-owner -- --email you@example.com --name "Tu nombre"
```

`db:seed` does nothing if the store already has data. Run `db:migrate` again (before deploying)
whenever a release includes a new file in `drizzle/`.

## 4. Vercel

1. Import the GitHub repository. Framework preset: **Other** (Nitro detects Vercel and emits
   `.vercel/output`). Build command `npm run build`, install command `npm install`.
2. Environment variables — set them for **Production only** so preview deployments never touch
   live data (previews will show an error page until you add a separate test database):

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | `mysql://kidloo_app:<pw>@<host>:25060/kidloo` |
   | `DATABASE_CA_CERT` | PEM contents of the CA certificate |
   | `SESSION_SECRET` | 64+ random characters (`openssl rand -hex 32`) |
   | `STORAGE_DRIVER` | `spaces` |
   | `SPACES_ENDPOINT` | `https://nyc3.digitaloceanspaces.com` |
   | `SPACES_REGION` | `nyc3` |
   | `SPACES_BUCKET` | bucket name |
   | `SPACES_KEY` / `SPACES_SECRET` | the Spaces access key |
   | `SPACES_CDN_URL` | CDN base URL, no trailing slash |
   | `PUBLIC_SITE_URL` | `https://<your-domain>` |

3. Deploy, add your domain, then sign in at `https://<your-domain>/admin`.

## 5. First-day checklist (in the admin)

- **Ajustes › WhatsApp:** the number that receives orders — then tap "Probar".
- **Ajustes › Pago:** replace the "(por configurar)" placeholders with real Pago Móvil / Zelle data.
- **Ajustes › Entrega:** costs and the data each option asks for.
- **Ajustes › General:** contact data, Instagram, logo.
- **Upload test:** in Productos, add a photo to any product and save. If the upload fails, check the
  bucket CORS rule (step 2) and that the Spaces key can write to the bucket.
- Place a test order from your phone; cancel it afterwards in **Pedidos**.

## Password reset

There is no reset email. Run `npm run create-owner` with the same email (step 3): it sets a new
password and signs that account out everywhere. Other admins can be reactivated or recreated by
the owner in **Ajustes › Usuarios**.
