import { and, desc, gt } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { dossiers, getDb } from "@/lib/db";
import {
  buildCanonicalUrl,
  getSiteUrl,
  isSitemapEligibleDossier,
} from "@/lib/rules/seo";

export const revalidate = 3600;

const SITE_URL = getSiteUrl();

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/apellidos`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
    },
  ];

  try {
    const db = getDb();
    const now = new Date();
    const rows = await db
      .select({
        slug: dossiers.slug,
        payload: dossiers.payload,
        highlights: dossiers.highlights,
        totalHits: dossiers.totalHits,
        expiresAt: dossiers.expiresAt,
        updatedAt: dossiers.updatedAt,
        createdAt: dossiers.createdAt,
      })
      .from(dossiers)
      .where(and(gt(dossiers.totalHits, 0), gt(dossiers.expiresAt, now)))
      .orderBy(desc(dossiers.updatedAt))
      .limit(10000);

    const seen = new Set<string>();
    for (const row of rows) {
      if (seen.has(row.slug)) continue;
      if (!isSitemapEligibleDossier(row, now)) continue;
      seen.add(row.slug);

      entries.push({
        url: buildCanonicalUrl(row.slug, SITE_URL),
        lastModified: row.updatedAt ?? row.createdAt,
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }
  } catch {
    // Si la DB no responde durante el build o un pico, devolvemos al menos el Home
  }

  return entries;
}
