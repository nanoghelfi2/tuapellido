import { desc, gt } from "drizzle-orm";
import type { MetadataRoute } from "next";
import { dossiers, getDb } from "@/lib/db";

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://tuapellido.fun"
).replace(/\/+$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 1,
    },
  ];

  try {
    const db = getDb();
    const rows = await db
      .select({
        slug: dossiers.slug,
        createdAt: dossiers.createdAt,
      })
      .from(dossiers)
      .where(gt(dossiers.totalHits, 0))
      .orderBy(desc(dossiers.views))
      .limit(10000);

    for (const row of rows) {
      entries.push({
        url: `${SITE_URL}/${row.slug}`,
        lastModified: row.createdAt,
        changeFrequency: "monthly",
        priority: 0.7,
      });
    }
  } catch {
    // Si la DB no responde durante el build o un pico, devolvemos al menos el Home
  }

  return entries;
}
