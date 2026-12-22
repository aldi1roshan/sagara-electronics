# Sagara Electronics

A bilingual (Indonesian and English) B2B electronics catalog with inquiry management. Visitors browse products, build an inquiry list and send it. Administrators assign inquiries to sales representatives, who follow them through to a quotation. There is no checkout and no payment.

This is a portfolio project. The company, customers, inquiries and contact details are fictional. Brand names are demonstration catalog references. Product specifications and prices were written for the demo and have not been checked against manufacturers.

## What is inside

| Area | Path | Who |
| --- | --- | --- |
| Public catalog, inquiry form, company pages | `/id`, `/en` | Everyone |
| Admin dashboard: analytics, products, categories, brands, inquiries, customers, users, settings | `/id/admin` | `ADMIN` |
| Sales dashboard: assigned inquiries, status, notes, follow-ups | `/id/sales` | `SALES` |

**Stack:** Next.js 16 (App Router), React 19, TypeScript (strict), Tailwind CSS 4, Radix-based UI components, Supabase (Postgres, Auth, Storage), next-intl, Zod, React Hook Form, Recharts, Vitest, Playwright.

## Run it locally

You need Node.js 20.9 or newer and a running Docker.

```bash
npm install
```

```bash
npm run db:start
```

This starts Supabase in Docker, applies the migrations and prints the local URL and keys. Copy the environment file and fill it in with them:

```bash
cp .env.example .env.local
```

| Variable | Value for local use |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | `http://localhost:3000` |
| `NEXT_PUBLIC_SUPABASE_URL` | `http://127.0.0.1:54321` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key |
| `SUPABASE_SECRET_KEY` | The secret key. Server only |
| `RATE_LIMIT_SALT` | Any random string, for example from `openssl rand -hex 32` |
| `SEED_USER_PASSWORD` | A password of your choice (10+ characters) for the demo accounts |

Load the demo data, then start the app:

```bash
npm run db:seed
```

```bash
npm run dev
```

Open http://localhost:3000. Staff log in at `/id/login` with `SEED_USER_PASSWORD`:

| Account | Role |
| --- | --- |
| `admin@sagara-electronics.example` | Admin |
| `raka@sagara-electronics.example` | Sales |
| `maya@sagara-electronics.example` | Sales |
| `bagas@sagara-electronics.example` | Sales |

Password reset emails are caught locally at http://127.0.0.1:54324.

If Docker reports a rate limit while downloading images from `public.ecr.aws`, set `SUPABASE_INTERNAL_IMAGE_REGISTRY=docker.io` for `npm run db:start`.

## Database

The schema lives in `supabase/migrations`, in order: tables, functions, views and analytics, security. To change it, add a migration; do not edit one that has been applied anywhere.

```bash
npx supabase migration new describe_the_change
```

```bash
npm run db:reset
```

`db:reset` deletes the local database and applies every migration again, so run `npm run db:seed` afterwards. Then refresh the generated types with `npm run db:types`.

The seed creates 8 categories, 10 brands, 40 products with 120 images, 15 customers, 25 inquiries and 4 staff accounts. Running it again adds nothing twice. It refuses to touch a hosted project unless you add `-- --allow-remote`.

## Tests

```bash
npm test
```

```bash
npm run test:integration
```

```bash
npm run build && npm run test:e2e
```

Unit tests need nothing else. Integration and browser tests need the local Supabase with seed data, create their own records and remove them afterwards. They refuse to run against a hosted project. For the browser tests on a new machine, run `npx playwright install chromium` once.

## Deploy to Supabase and Vercel

1. Create a Supabase project, then link it and apply the migrations:

   ```bash
   npx supabase link --project-ref YOUR_PROJECT_REF
   ```

   ```bash
   npm run db:push
   ```

2. In the Supabase dashboard, under **Authentication**:
   - turn off new sign-ups; staff accounts are created by an admin
   - set the **Site URL** to your domain and add `https://YOUR_DOMAIN/auth/callback` to the redirect URLs
   - paste `supabase/templates/recovery.html` into the *Reset password* email template
   - set the minimum password length to 10 and configure your own SMTP server; the built-in one is only meant for testing
3. Import the repository in Vercel and set every variable from `.env.example` except `SEED_USER_PASSWORD`. `NEXT_PUBLIC_*` values are built in, so set them before the first build.
4. Create the first admin: add a user under **Authentication > Users**, then run this in the SQL editor:

   ```sql
   update auth.users
   set raw_app_meta_data = raw_app_meta_data || '{"role": "ADMIN"}'
   where email = 'you@example.com';
   ```

   To load the demo data instead, point `.env.local` at the project and run `npm run db:seed -- --allow-remote`.
5. Log in and fill in **Settings**. The WhatsApp button stays hidden until a valid number is saved.

The app relies on Vercel setting the visitor's IP headers for rate limiting. On another host, make sure the proxy overwrites `x-real-ip`.

## Roles and access

- A role is stored in the account's `app_metadata`, which users cannot change, and copied to `profiles` by a database trigger.
- Row level security decides what each role can read and write. A sales representative cannot read another representative's inquiries or customers, even by calling the API directly.
- Deactivating an account takes effect on its next request.

## Images

The product pictures are original 3D illustrations rendered by `scripts/renders`, so there are no licensing restrictions. Replace them with real photos under **Admin > Products**.

More detail: [CLAUDE.md](CLAUDE.md) for architecture and conventions, [IMPLEMENTATION_STATUS.md](IMPLEMENTATION_STATUS.md) for the checklist and test results.
