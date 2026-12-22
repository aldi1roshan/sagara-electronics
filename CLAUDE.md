# Sagara Electronics: development guide

B2B catalog plus inquiry management. An inquiry is the conversion: never add checkout or payment.

## Commands

| Task | Command |
| --- | --- |
| Develop | `npm run dev` |
| Lint, types | `npm run lint`, `npm run typecheck` |
| Unit and component tests | `npm test` |
| Database and security tests | `npm run test:integration` (local Supabase + seed) |
| Browser tests | `npm run build && npm run test:e2e` (local Supabase + seed, port 3100) |
| Database | `npm run db:start`, `db:stop`, `db:reset`, `db:seed`, `db:types`, `db:push` |

Run lint, typecheck and all three test suites before calling work finished.

## Directories

```
messages/            id.json and en.json (same keys; a unit test enforces it)
src/app/[locale]/    (site) public, (auth) login and reset, admin, sales
src/app/api/         image upload; everything else uses Server Actions
src/features/<name>/ schema.ts (Zod), queries.ts (reads), actions.ts (writes), components
src/components/      ui/ primitives, layout/, shared pieces
src/lib/             Supabase clients, auth guards, formatting, rate limiting
src/proxy.ts         locale routing and session refresh (Next.js 16 name for middleware)
supabase/            migrations, seed, email template, local config
scripts/renders/     generator for the product illustrations
tests/               unit, integration, e2e, support
```

## Architecture

- **Three Supabase clients, all server-side.** `supabase/public.ts` is anonymous and cookie-free, so its reads can be cached. `supabase/server.ts` acts as the logged-in user under row level security. `supabase/admin.ts` holds the secret key. There is no browser client; session cookies are httpOnly.
- **The secret key is used for four things only:** submitting an inquiry, rate limiting, Auth administration, and staff profile updates. The last two come after `authorize("ADMIN")`.
- **Reads** happen in Server Components through `queries.ts`. Public catalog and settings queries are cached under `CATALOG_TAG` and `SETTINGS_TAG`; an action that changes them calls `updateTag`.
- **Writes** are Server Actions returning `ActionResult`. Order: parse with Zod, `authorize()`, write, revalidate. Use `dbFailure()` for database errors; it hides anything unexpected.
- **Rules that must hold live in Postgres:** transactional submission, allowed status changes, assignment, publish requirements, last-admin protection. Multi-table writes go through one RPC (`save_product`, `save_category`, `submit_inquiry`). The database raises an error code; `errors.<CODE>` in the messages translates it.
- **Catalog filters live in the URL.** `features/catalog/params.ts` parses and serializes them.
- **The inquiry list** is in localStorage and stores ids and quantities only. Names and prices always come from the server, and prices are copied into `inquiry_items` on submission.

## Coding standards

- TypeScript strict, no `any`. Types come from `src/types/database.ts` (generated, do not edit) through the aliases in `src/types/index.ts`.
- Server Components by default. Add `"use client"` only for interaction. Constants shared with the server must not live in a client module.
- Every visible string goes into both message files. Zod messages are keys in `validation`. Use `Link` and `useRouter` from `@/i18n/navigation`.
- Colors, radii and fonts come from the tokens in `globals.css`. No glass effects, no decorative gradients.
- Format money with `formatIDR` and dates with `formatDate` (always Jakarta time).
- Build form fields with `Field`; it connects label, hint and error for assistive technology.

## Database workflow

1. `npx supabase migration new <name>`; never edit an applied migration.
2. New table: enable row level security, add policies, and grant only what each role needs. Nothing is granted by default.
3. New function: set `search_path = ''`, qualify names, revoke from `public`, then grant.
4. `npm run db:reset && npm run db:seed && npm run db:types`, then extend `tests/integration`.

## Security requirements

- Call `requirePageRole(role)` in every dashboard page, not only in the layout, and `authorize()` in every action and route handler. Hiding a button is not access control.
- Read roles from `app_metadata` or `profiles`, never from `user_metadata`.
- Never import `supabase/admin.ts` without an authorization check or rate limit in front of it. Never prefix a secret with `NEXT_PUBLIC_`.
- Uploads go through `/api/admin/uploads`, which decodes and re-encodes every image.
- Public forms need server-side validation and a rate limit. Store only hashed IP addresses.
- Tests must never run against a hosted project (`tests/support/supabase.ts` enforces this).
- Keep the wording about brands: demonstration catalog references, never "authorized distributor".
