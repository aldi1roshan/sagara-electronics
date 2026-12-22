import type { MetadataRoute } from "next";
import { env } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/auth/", "/*/admin", "/*/sales", "/*/login", "/*/inquiry"] },
    sitemap: `${env.siteUrl}/sitemap.xml`,
  };
}
