import { fetchJson } from "@/lib/http";
import {
  COMPLEMENT_TIMEOUT_MS,
  GBIF_BACKBONE_DATASET_KEY,
  GBIF_KINGDOM_LABELS,
} from "@/lib/rules/config";
import {
  findMatchedVariant,
  pickEnglishVernacularName,
  pickSpanishVernacularName,
  type VernacularNameRaw,
} from "@/lib/rules/enrichment";
import { toAsciiFallbackQuery } from "@/lib/rules/surname";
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

interface GbifVernacularResponse {
  results?: VernacularNameRaw[];
}

const MAX_SPECIES = 6;

export async function searchGbifSpecies(
  surname: ParsedSurname
): Promise<GbifSpecies[]> {
  // La nomenclatura binomial científica usa caracteres ASCII latinizados
  const base = toAsciiFallbackQuery(surname.queryCompact).replace(/[^a-z]/g, "");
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

  const seen = new Set<string>();
  const species: GbifSpecies[] = [];

  for (const res of responses) {
    if (species.length >= MAX_SPECIES) break;
    if (!res.ok) continue;
    for (const sp of res.data?.results ?? []) {
      const scientificName = sp.canonicalName || sp.scientificName || "";
      if (!scientificName || seen.has(scientificName)) continue;

      // Rotula el origen del match con la variante latina que lo produjo (D-034)
      const matchedVariant = findMatchedVariant(
        toAsciiFallbackQuery(scientificName),
        variants
      );
      if (!matchedVariant) continue;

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
        matchedVariant,
        commonNameOriginal: null,
        commonNameEs: null,
      });

      if (species.length >= MAX_SPECIES) break;
    }
  }

  return enrichWithVernacularNames(species);
}

async function fetchVernacularNames(key: number): Promise<VernacularNameRaw[]> {
  const res = await fetchJson<GbifVernacularResponse>(
    `https://api.gbif.org/v1/species/${key}/vernacularNames?limit=50`,
    { timeoutMs: COMPLEMENT_TIMEOUT_MS }
  );
  if (!res.ok) return [];
  return res.data?.results ?? [];
}

/**
 * Completa nombres comunes: `commonNameEs` con el nombre nativo en español (`spa`)
 * y `commonNameOriginal` con el nombre en inglés, que el orquestador traduce si no hay español.
 * Nunca modifica el nombre científico. Si falla, deja los nombres en null.
 */
async function enrichWithVernacularNames(
  species: GbifSpecies[]
): Promise<GbifSpecies[]> {
  const settled = await Promise.allSettled(
    species.map((item) =>
      item.key ? fetchVernacularNames(item.key) : Promise.resolve([])
    )
  );

  return species.map((item, idx) => {
    const result = settled[idx];
    const names = result.status === "fulfilled" ? result.value : [];
    return {
      ...item,
      commonNameEs: pickSpanishVernacularName(names),
      commonNameOriginal: pickEnglishVernacularName(names),
    };
  });
}
