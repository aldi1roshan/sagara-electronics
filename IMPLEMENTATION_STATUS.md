# Implementation status

Last updated: 22 December 2026

## Checklist

**Public site**
- [x] Home, products, product detail, categories, brands, about, contact, privacy, terms
- [x] Search by name, SKU, model and brand; filters for category, brand, price and availability; sorting; pagination; state in the URL
- [x] Loading, empty, error and not-found states
- [x] Inquiry list kept in the browser, quantities, validated form, reference number
- [x] Transactional submission with duplicate protection, rate limiting and bot checks
- [x] Contact options from Settings; WhatsApp button appears once a valid number is saved

**Admin**
- [x] Overview figures, four analytics charts with date ranges, recent inquiries, activity, popular products
- [x] Products: list, search, filters, create, edit, publish, unpublish, archive, restore, images, specifications, featured, SEO
- [x] Categories and brands: create, edit, images or logos, translations, archive or deactivate, product counts
- [x] Inquiries: search, filters, assignment, status, notes, follow-ups, history
- [x] Customers: list, search, details, history, statistics
- [x] Users: create, edit, change role, activate, deactivate
- [x] Settings: company, contact, social links, metadata, default language
- [x] In-app notifications

**Sales**
- [x] Own inquiries only, figures per status, status updates, notes, follow-ups, recent activity

**Foundation**
- [x] Indonesian and English for the whole interface, including validation and errors
- [x] Login, logout, password reset by email, protected routes
- [x] Row level security on every table, storage policies, security headers
- [x] Migrations, repeatable seed, generated types
- [x] Unit, integration and browser tests

**Not included**
- [ ] Email or WhatsApp notifications about new inquiries (in-app only)
- [ ] Production deployment

## Test results

All run on 22 December 2026 against a local Supabase stack rebuilt from the migrations and seed.

| Check | Result |
| --- | --- |
| `npm run lint` | No errors or warnings |
| `npm run typecheck` | Passed |
| `npm test` | 44 passed |
| `npm run test:integration` | 34 passed |
| `npm run test:e2e` | 25 passed (Chromium, production build) |
| `npm run build` | Passed, with and without environment variables |
| axe-core, WCAG 2.1 A and AA rules, 15 pages | No violations |
| `npm audit --omit=dev` | 0 vulnerabilities |

Where the required scenarios are covered:

| Scenario | Test |
| --- | --- |
| 1–5 Browse, search and filter, details, language, several products | `tests/e2e/public.spec.ts` |
| 6–7 Submit an inquiry, stored in PostgreSQL | `tests/e2e/inquiry.spec.ts` |
| 8–9 Create, edit, publish and archive products | `tests/e2e/admin.spec.ts` |
| 10–13 Assign, sales access, isolation between sales, history | `tests/e2e/inquiry.spec.ts`, `tests/integration/database.test.ts` |
| 14–15 Dashboards need a login, private data stays private | `tests/e2e/access.spec.ts`, `tests/integration/database.test.ts` |

## Known limitations

- Not tested against a hosted Supabase project or on Vercel, nor in Firefox or Safari.
- Product images are 3D illustrations, not photos of the exact models. Specifications and prices are demo content and need checking before real use.
- The Content Security Policy allows inline scripts, which Next.js needs without a per-request nonce.
- The privacy policy and terms are plain-language drafts, not reviewed by a lawyer.
- Rate limits count per IP address, so a large office behind one address shares the limit of five inquiries an hour.

## Setup you need to do

See *Deploy to Supabase and Vercel* in [README.md](README.md): a Supabase project, environment variables, Auth settings and SMTP, the first admin, and real company details in Settings.

## Assumptions

- Prices are in rupiah without decimals.
- Customers have no accounts. They are identified by email address, and the contact details on each inquiry are kept as submitted.
- An admin can set any status; sales follow Assigned → Contacted → Quoted → Won or Lost → Closed.
- Products and categories are archived rather than deleted, so inquiry history stays intact.
- Dates and analytics use Jakarta time.
