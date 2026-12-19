import { fetchJson } from "@/lib/http";
import {
  OSM_IGNORED_VALUES,
  OSM_KEY_LABELS,
  OSM_VALUE_LABELS,
} from "@/lib/rules/config";
import { matchesExactSurname } from "@/lib/rules/filters";
import { normalizeText } from "@/lib/rules/surname";
import type { ParsedSurname, WorldPlace } from "@/types/dossier";

interface PhotonFeature {
  geometry?: {
    coordinates?: [number, number];
  };
  properties?: {
    osm_id?: number;
    osm_key?: string;
    osm_value?: string;
    name?: string;
    street?: string;
    city?: string;
    state?: string;
    country?: string;
  };
}

interface PhotonResponse {
  features?: PhotonFeature[];
}

export async function searchWorldPlaces(
  surname: ParsedSurname
): Promise<WorldPlace[]> {
  const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(surname.queryPlain)}&limit=30`;
  const res = await fetchJson<PhotonResponse>(url);
  if (!res.ok) {
    throw new Error(`Photon API failed with HTTP ${res.status}`);
  }

  const features = res.data?.features ?? [];
  const seen = new Set<string>();
  const results: WorldPlace[] = [];

  for (let i = 0; i < features.length; i++) {
    const f = features[i];
    const p = f.properties;
    const coords = f.geometry?.coordinates;
    if (!p || !coords || coords.length < 2) continue;

    const name = p.name || p.street || "";
    if (!matchesExactSurname(name, surname.exactRegex)) continue;

    const [lon, lat] = coords;
    const country = p.country || "Desconocido";
    const city = p.city || p.state || "";
    const location = [city, country].filter(Boolean).join(", ");

    const dedupeKey = `${normalizeText(name)}|${normalizeText(location)}`;
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const osmKey = p.osm_key || "place";
    const baseType = OSM_KEY_LABELS[osmKey] || `📍 ${osmKey}`;
    const rawVal = p.osm_value;
    const detail =
      rawVal && !OSM_IGNORED_VALUES.has(rawVal)
        ? OSM_VALUE_LABELS[rawVal] || rawVal
        : null;

    results.push({
      id: `osm-${p.osm_id ?? i}`,
      name,
      category: detail ? `${baseType} (${detail})` : baseType,
      location,
      country,
      coords: { lat, lon },
      streetViewUrl: `https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=${lat},${lon}`,
      source: "osm",
    });

    if (results.length >= 12) break;
  }

  return results;
}
