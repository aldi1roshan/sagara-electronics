/**
 * Loads the demonstration dataset into the Supabase project configured in the
 * environment. Safe to run more than once: catalog rows are updated in place
 * and existing demo inquiries are left untouched.
 */
import { createHash, randomBytes } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "../../src/types/database";
import { brands, categories, customers, inquiries, users } from "./demo";
import { products, SPEC } from "./products";

for (const file of [".env.local", ".env"]) if (existsSync(file)) process.loadEnvFile(file);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const secret = process.env.SUPABASE_SECRET_KEY;
if (!url || !secret) throw new Error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SECRET_KEY first (see .env.example).");
const isLocal = ["127.0.0.1", "localhost"].includes(new URL(url).hostname);
if (!isLocal && !process.argv.includes("--allow-remote")) {
  throw new Error(`Refusing to seed ${new URL(url).hostname}. Re-run with --allow-remote to load demo data there.`);
}

const db = createClient<Database>(url, secret, { auth: { persistSession: false } });
type Result = { data: unknown; error: { message: string } | null };
const ok = <R extends Result>(result: R): NonNullable<Extract<R, { error: null }>["data"]> => {
  if (result.error) throw new Error(result.error.message);
  return result.data as NonNullable<Extract<R, { error: null }>["data"]>;
};
const uuid = (seed: string) => {
  const h = createHash("sha256").update(`sagara:${seed}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};
const slugify = (s: string) => s.toLowerCase().replace(/\./g, "-").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const imageFile = (sku: string, n: number) => path.join("supabase/seed/images", `${sku.toLowerCase()}-${n}.webp`);

async function upload(file: string, target: string) {
  ok(await db.storage.from("catalog").upload(target, readFileSync(file), { contentType: "image/webp", upsert: true, cacheControl: "31536000" }));
  return target;
}

async function seedUsers() {
  const password = process.env.SEED_USER_PASSWORD || randomBytes(12).toString("base64url");
  const existing = new Map(ok(await db.from("profiles").select("id, email")).map((p) => [p.email, p.id]));
  const ids: Record<string, string> = {};
  let created = 0;
  for (const u of users) {
    const known = existing.get(u.email);
    if (known) { ids[u.key] = known; continue; }
    const { user } = ok(await db.auth.admin.createUser({
      email: u.email, password, email_confirm: true,
      user_metadata: { full_name: u.name, phone: u.phone }, app_metadata: { role: u.role },
    }));
    ids[u.key] = user.id;
    created++;
  }
  console.log(`users: ${created} created, ${users.length - created} already present`);
  if (created) {
    console.log(process.env.SEED_USER_PASSWORD ? "  password: value of SEED_USER_PASSWORD" : `  generated password for new demo users: ${password}`);
  }
  return ids;
}

async function seedCatalog() {
  const categoryIds: Record<string, string> = {};
  for (const c of ok(await db.from("categories").select("id, slug"))) categoryIds[c.slug] = c.id;
  for (const [i, c] of categories.entries()) {
    const image_path = await upload(imageFile(c.image, 1), `categories/${c.slug}.webp`);
    categoryIds[c.slug] = ok(await db.rpc("save_category", {
      p_id: (categoryIds[c.slug] ?? null) as string,
      p: { slug: c.slug, image_path, sort_order: i + 1, name_id: c.id[0], description_id: c.id[1], name_en: c.en[0], description_en: c.en[1] },
    }));
  }
  const brandRows = ok(await db.from("brands").upsert(
    brands.map(([name, slug, description_id, description_en]) => ({ name, slug, description_id, description_en })), { onConflict: "slug" }).select("id, slug"));
  const brandIds = Object.fromEntries(brandRows.map((b) => [b.slug, b.id]));

  const productIds: Record<string, string> = {};
  for (const x of ok(await db.from("products").select("id, sku"))) productIds[x.sku] = x.id;
  const viewId = ["tampak samping", "tampak sudut", "tampak depan"], viewEn = ["side view", "angled view", "front view"];
  await Promise.all([0, 1, 2, 3].map(async (lane) => {
    for (const x of products.filter((_, i) => i % 4 === lane)) {
      const images = await Promise.all([1, 2, 3].map(async (n) => ({
        storage_path: await upload(imageFile(x.sku, n), `products/demo/${x.sku.toLowerCase()}-${n}.webp`),
        alt_id: `${x.name[0]}, ${viewId[n - 1]}`, alt_en: `${x.name[1]}, ${viewEn[n - 1]}`,
      })));
      productIds[x.sku] = ok(await db.rpc("save_product", {
        p_id: (productIds[x.sku] ?? null) as string,
        p: {
          sku: x.sku, model: x.model, slug: slugify(x.name[1]), brand_id: brandIds[x.brand], category_id: categoryIds[x.category],
          regular_price: x.price, promo_price: x.promo ?? null, availability: x.availability ?? "IN_STOCK", status: "PUBLISHED", is_featured: x.featured ?? false,
          translations: (["id", "en"] as const).map((locale, i) => ({
            locale, name: x.name[i], description: x.description[i], highlights: x.highlights.map((h) => h[i]),
            seo_title: x.name[i], seo_description: x.description[i].split(". ")[0].replace(/\.?$/, "."),
          })),
          specifications: x.specs.map(([key, value]) => {
            const [value_id, value_en] = typeof value === "string" ? [value, value] : value;
            return { name_id: SPEC[key][0], name_en: SPEC[key][1], value_id, value_en };
          }),
          images,
        },
      }));
    }
  }));
  // Spread creation dates so "newest" has a meaningful order.
  await Promise.all(products.map(async (x, i) => ok(await db.from("products")
    .update({ created_at: new Date(Date.now() - ((i * 7) % 40) * 2 * 864e5 - 100 * 864e5).toISOString() }).eq("sku", x.sku).select("id"))));
  console.log(`catalog: ${categories.length} categories, ${brands.length} brands, ${products.length} products, ${products.length * 3} images`);
  return productIds;
}

async function seedInquiries(userIds: Record<string, string>, productIds: Record<string, string>) {
  const customerRows = ok(await db.from("customers").upsert(
    customers.map(([full_name, company_name, email, phone, country], i) => ({
      full_name, company_name, email, phone, country,
      created_at: new Date(Date.now() - Math.max(...inquiries.filter((q) => q.c === i).map((q) => q.days)) * 864e5).toISOString(),
    })), { onConflict: "email_normalized" }).select("id, email"));
  const customerIds = Object.fromEntries(customerRows.map((c) => [c.email, c.id]));
  const present = new Set(ok(await db.from("inquiries").select("submission_key")).map((q) => q.submission_key));
  const bySku = Object.fromEntries(products.map((x) => [x.sku, x]));
  let created = 0;

  for (const [i, q] of [...inquiries.entries()].reverse()) {
    const submission_key = uuid(`inquiry-${i}`);
    if (present.has(submission_key)) continue;
    const [name, company, email, phone, country] = customers[q.c];
    const start = Date.now() - q.days * 864e5;
    // Each step happens later than the previous one and never in the future.
    const at = (step: number) => new Date(start + (Date.now() - start) * (1 - 0.72 ** step) * Math.min(1, 9 / Math.max(q.days, 9))).toISOString();
    const sales = q.sales ? userIds[`sales${q.sales}`] : null;
    const status = q.path.at(-1) ?? "NEW";
    const { id } = ok(await db.from("inquiries").insert({
      customer_id: customerIds[email], assigned_to: sales, assigned_at: sales ? at(1) : null, status, message: q.message,
      contact_name: name, contact_company: company, contact_email: email, contact_phone: phone, contact_country: country,
      locale: q.locale ?? "id", privacy_consent_at: at(0), submission_key, items_signature: `demo-${i}`,
      submitted_at: at(0), updated_at: at(q.path.length),
    }).select("id").single());
    ok(await db.from("inquiry_items").insert(q.items.map(([sku, quantity]) => ({
      inquiry_id: id, product_id: productIds[sku], product_name_id: bySku[sku].name[0], product_name_en: bySku[sku].name[1],
      sku_snapshot: sku, quantity, unit_price_snapshot: bySku[sku].promo ?? bySku[sku].price,
    }))).select("id"));
    ok(await db.from("inquiry_status_history").insert([null, ...q.path].map((next, step) => ({
      inquiry_id: id, previous_status: step === 0 ? null : step === 1 ? "NEW" as const : q.path[step - 2], new_status: next ?? "NEW" as const,
      changed_by: step === 0 ? null : step === 1 ? userIds.admin : sales,
      description: step === 1 ? `→ ${users.find((u) => u.key === `sales${q.sales}`)!.name}` : null, created_at: at(step),
    }))).select("id"));
    if (q.note) ok(await db.from("inquiry_internal_notes").insert({ inquiry_id: id, author_id: sales, body: q.note, created_at: at(1.5) }).select("id"));
    if (q.followUp) {
      const [type, summary, done] = q.followUp;
      ok(await db.from("inquiry_follow_ups").insert({
        inquiry_id: id, author_id: sales, type, summary, created_at: at(1.6),
        scheduled_at: done ? at(1.8) : new Date(Date.now() + 2 * 864e5).toISOString(), completed_at: done ? at(1.9) : null,
      }).select("id"));
    }
    if (status === "NEW") ok(await db.from("notifications").insert({ user_id: userIds.admin, type: "INQUIRY_CREATED", inquiry_id: id, created_at: at(0), data: { company } }).select("id"));
    if (status === "ASSIGNED") ok(await db.from("notifications").insert({ user_id: sales!, type: "INQUIRY_ASSIGNED", inquiry_id: id, created_at: at(1), data: { company } }).select("id"));
    created++;
  }
  console.log(`customers: ${customers.length}; inquiries: ${created} created, ${inquiries.length - created} already present`);
}

const userIds = await seedUsers();
const productIds = await seedCatalog();
await seedInquiries(userIds, productIds);
