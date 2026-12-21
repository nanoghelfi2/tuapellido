import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/rules/seo";

const SITE_URL = getSiteUrl();

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/preview/", "/api/asteroid/"],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
