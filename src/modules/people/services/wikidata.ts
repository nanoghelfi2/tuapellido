import { fetchJson } from "@/lib/http";
import { WIKIDATA_IGNORED_QIDS } from "@/lib/rules/config";
import { matchesExactSurname } from "@/lib/rules/filters";
import type { ParsedSurname, WikidataEntity, WorldPlace } from "@/types/dossier";

interface WikidataSearchResponse {
  query?: {
    search?: Array<{ title: string }>;
  };
}

interface WikidataEntityRaw {
  labels?: Record<string, { value?: string }>;
  descriptions?: Record<string, { value?: string }>;
  claims?: {
    P31?: Array<{ mainsnak?: { datavalue?: { value?: { id?: string } } } }>;
    P625?: Array<{
      mainsnak?: {
        datavalue?: { value?: { latitude?: number; longitude?: number } };
      };
    }>;
    P18?: Array<{ mainsnak?: { datavalue?: { value?: string } } }>;
  };
  sitelinks?: Record<string, { title?: string } | undefined>;
}

function resolveEntityUrl(
  id: string,
  sitelinks: WikidataEntityRaw["sitelinks"]
): string {
  const esTitle = sitelinks?.eswiki?.title;
  if (esTitle) {
    return `https://es.wikipedia.org/wiki/${encodeURIComponent(esTitle.replace(/ /g, "_"))}`;
  }
  const enTitle = sitelinks?.enwiki?.title;
  if (enTitle) {
    return `https://en.wikipedia.org/wiki/${encodeURIComponent(enTitle.replace(/ /g, "_"))}`;
  }
  const itTitle = sitelinks?.itwiki?.title;
  if (itTitle) {
    return `https://it.wikipedia.org/wiki/${encodeURIComponent(itTitle.replace(/ /g, "_"))}`;
  }
  return `https://www.wikidata.org/wiki/${id}`;
}

interface WikidataEntitiesResponse {
  entities?: Record<string, WikidataEntityRaw>;
}

export interface WikidataServiceResult {
  people: WikidataEntity[];
  places: WorldPlace[];
  /** Mapa id -> descripción original en inglés/italiano que falta en español */
  descriptionsToTranslate: Record<string, string>;
}

export async function searchWikidata(
  surname: ParsedSurname
): Promise<WikidataServiceResult> {
  const query = surname.isCompound
    ? surname.queryExactPhrase
    : surname.queryPlain;

  const searchUrl = `https://www.wikidata.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=15&format=json`;
  const searchRes = await fetchJson<WikidataSearchResponse>(searchUrl);
  if (!searchRes.ok) {
    throw new Error(`Wikidata search failed with HTTP ${searchRes.status}`);
  }

  const hits = searchRes.data?.query?.search ?? [];
  if (hits.length === 0) {
    return { people: [], places: [], descriptionsToTranslate: {} };
  }

  const ids = hits.map((h) => h.title).join("|");
  const detailsUrl = `https://www.wikidata.org/w/api.php?action=wbgetentities&ids=${ids}&props=labels|descriptions|claims|sitelinks&languages=es|en|it&format=json`;
  const detailsRes = await fetchJson<WikidataEntitiesResponse>(detailsUrl);
  if (!detailsRes.ok) {
    throw new Error(`Wikidata details failed with HTTP ${detailsRes.status}`);
  }

  const entities = detailsRes.data?.entities ?? {};
  const parsedEntities: Array<{
    entity: WikidataEntity;
    needsTranslation: boolean;
  }> = [];

  for (const hit of hits) {
    const ent = entities[hit.title];
    if (!ent) continue;

    const label =
      ent.labels?.es?.value ||
      ent.labels?.en?.value ||
      ent.labels?.it?.value ||
      hit.title;

    if (!matchesExactSurname(label, surname.exactRegex)) continue;

    const p31Ids = (ent.claims?.P31 ?? [])
      .map((c) => c.mainsnak?.datavalue?.value?.id)
      .filter((id): id is string => Boolean(id));

    if (p31Ids.some((id) => WIKIDATA_IGNORED_QIDS.has(id))) continue;

    const descEs = ent.descriptions?.es?.value;
    const descFallback =
      ent.descriptions?.en?.value || ent.descriptions?.it?.value || null;
    const description = descEs || descFallback || "Sin descripción";
    const needsTranslation = !descEs && Boolean(descFallback);

    const rawCoords = ent.claims?.P625?.[0]?.mainsnak?.datavalue?.value;
    const coords =
      rawCoords &&
      typeof rawCoords.latitude === "number" &&
      typeof rawCoords.longitude === "number"
        ? { lat: rawCoords.latitude, lon: rawCoords.longitude }
        : null;

    const photoFile = ent.claims?.P18?.[0]?.mainsnak?.datavalue?.value ?? null;
    const sitelinks = Object.keys(ent.sitelinks ?? {}).length;

    if (sitelinks === 0 && !descEs && !descFallback && !photoFile) continue;

    let type: WikidataEntity["type"] = "entity";
    if (p31Ids.includes("Q5")) {
      type = "person";
    } else if (coords) {
      type = "place";
    }

    parsedEntities.push({
      entity: {
        id: hit.title,
        name: label,
        description,
        type,
        sitelinks,
        imageUrl: photoFile
          ? `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(photoFile)}?width=400`
          : null,
        coords,
        url: resolveEntityUrl(hit.title, ent.sitelinks),
      },
      needsTranslation,
    });
  }

  parsedEntities.sort((a, b) => b.entity.sitelinks - a.entity.sitelinks);
  const topEntities = parsedEntities.slice(0, 8);

  const descriptionsToTranslate: Record<string, string> = {};
  const people: WikidataEntity[] = [];
  const places: WorldPlace[] = [];

  for (const { entity, needsTranslation } of topEntities) {
    if (needsTranslation) {
      descriptionsToTranslate[entity.id] = entity.description;
    }

    if (entity.type === "person" || entity.type === "entity") {
      people.push(entity);
    }

    if (entity.type === "place" && entity.coords) {
      places.push({
        id: `wd-${entity.id}`,
        name: entity.name,
        category: "📍 Lugar destacado (Wikidata)",
        location: entity.description,
        country: "",
        coords: entity.coords,
        streetViewUrl: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${entity.coords.lat},${entity.coords.lon}`,
        source: "wikidata",
      });
    }
  }

  return { people, places, descriptionsToTranslate };
}
