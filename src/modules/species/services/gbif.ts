import { fetchJson } from "@/lib/http";
import {
  GBIF_BACKBONE_DATASET_KEY,
  GBIF_KINGDOM_LABELS,
} from "@/lib/rules/config";
import { normalizeText } from "@/lib/rules/surname";
import type { GbifSpecies, ParsedSurname } from "@/types/dossier";

interface GbifSearchResponse {
  results?: Array<{
    key?: number;
    canonicalName?: string;
    scientificName?: string;
    kingdom?: string;
    class?: string;
    order?: string;
    family?: string;
  }>;
}

export async function searchGbifSpecies(
  surname: ParsedSurname
): Promise<GbifSpecies[]> {
  const base = surname.queryCompact.replace(/[^a-z]/g, "");
  if (base.length < 3) return [];

  const withoutFinalVowel = base.replace(/[aeiou]$/, "");
  const variants = Array.from(
    new Set([
      base,
      `${base}i`,
      `${base}ii`,
      `${base}ae`,
      `${base}ensis`,
      ...(withoutFinalVowel !== base && withoutFinalVowel.length >= 3
        ? [
            `${withoutFinalVowel}i`,
            `${withoutFinalVowel}ii`,
            `${withoutFinalVowel}ae`,
          ]
        : []),
    ])
  );

  const responses = await Promise.all(
    variants.map((variant) =>
      fetchJson<GbifSearchResponse>(
        `https://api.gbif.org/v1/species/search?q=${encodeURIComponent(variant)}&datasetKey=${GBIF_BACKBONE_DATASET_KEY}&rank=SPECIES&status=ACCEPTED&limit=10`
      )
    )
  );

  const variantRegex = new RegExp(`\\b(${variants.join("|")})\\b`, "i");
  const seen = new Set<string>();
  const species: GbifSpecies[] = [];

  for (const res of responses) {
    if (!res.ok) continue;
    for (const sp of res.data?.results ?? []) {
      const scientificName = sp.canonicalName || sp.scientificName || "";
      if (!scientificName || seen.has(scientificName)) continue;
      if (!variantRegex.test(normalizeText(scientificName))) continue;

      seen.add(scientificName);
      species.push({
        key: sp.key ?? 0,
        scientificName,
        kingdomLabel:
          (sp.kingdom && GBIF_KINGDOM_LABELS[sp.kingdom]) ||
          sp.kingdom ||
          "Organismo",
        taxonomy: [sp.class, sp.order, sp.family].filter(Boolean).join(" › "),
        url: `https://www.gbif.org/species/${sp.key}`,
      });

      if (species.length >= 6) return species;
    }
  }

  return species;
}
