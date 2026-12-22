import type { MetadataRoute } from "next";
import { getSitemapEntries } from "@/features/catalog/queries";
import { locales } from "@/i18n/routing";
import { env } from "@/lib/env";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getSitemapEntries().catch(() => []);
  const paths = [
    ...["", "/products", "/categories", "/brands", "/about", "/contact", "/privacy", "/terms"].map((path) => ({ path, lastModified: undefined })),
    ...products.map((p) => ({ path: `/products/${p.slug}`, lastModified: p.updated_at })),
  ];
  return paths.flatMap(({ path, lastModified }) => locales.map((locale) => ({
    url: `${env.siteUrl}/${locale}${path}`, lastModified,
    alternates: { languages: Object.fromEntries(locales.map((l) => [l, `${env.siteUrl}/${l}${path}`])) },
  })));
}
