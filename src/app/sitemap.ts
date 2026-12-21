import { and, desc, gt } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { isLocallyBlocked } from "@/lib/ai/moderation";
import { dossiers, getDb } from "@/lib/db";
import {
  buildCanonicalUrl,
  getSiteUrl,
  isIndexableDossier,
} from "@/lib/rules/seo";
import { parseSurname } from "@/lib/rules/surname";

export const revalidate = 3600;

const SITE_URL = getSiteUrl();
const RESERVED_SLUGS = new Set(["apellidos", "api", "sitemap.xml", "robots.txt"]);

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
        updatedAt: dossiers.updatedAt,
        createdAt: dossiers.createdAt,
      })
      .from(dossiers)
      .where(and(gt(dossiers.totalHits, 0), gt(dossiers.expiresAt, now)))
      .orderBy(desc(dossiers.updatedAt))
      .limit(10000);

    const seen = new Set<string>();
    for (const row of rows) {
      if (RESERVED_SLUGS.has(row.slug)) continue;
      if (seen.has(row.slug)) continue;
      if (!parseSurname(row.slug)) continue;
      if (isLocallyBlocked(row.slug)) continue;
      if (!isIndexableDossier(row.payload, row.highlights)) continue;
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
