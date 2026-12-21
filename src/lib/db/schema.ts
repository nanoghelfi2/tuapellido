import { desc, sql } from "drizzle-orm";
import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import type { DossierHighlights, DossierPayload } from "@/types/dossier";

export const dossiers = pgTable(
  "dossiers",
  {
    slug: text("slug").primaryKey(),
    displayName: text("display_name").notNull(),
    rulesVersion: integer("rules_version").notNull().default(1),
    payload: jsonb("payload").$type<DossierPayload>().notNull(),
    highlights: jsonb("highlights").$type<DossierHighlights>().notNull(),
    totalHits: integer("total_hits").notNull().default(0),
    views: integer("views").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [
    index("idx_dossiers_sitemap")
      .on(table.totalHits, desc(table.views))
      .where(sql`${table.totalHits} > 0`),
  ]
);

export type DossierRecord = typeof dossiers.$inferSelect;
export type NewDossierRecord = typeof dossiers.$inferInsert;
