import { fetchJson } from "@/lib/http";
import { matchesExactSurname } from "@/lib/rules/filters";
import {
  createExactWordRegex,
  toAsciiFallbackQuery,
} from "@/lib/rules/surname";
import type { NasaAsteroid, ParsedSurname } from "@/types/dossier";

interface NasaSbdbResponse {
  count?: number | string;
  list?: Array<{ name: string; pdes: string }>;
  object?: {
    fullname?: string;
    des?: string;
  };
  orbit?: {
    elements?: Array<{ name: string; value?: string | number }>;
  };
  phys_par?: Array<{ name: string; value?: string | number }>;
}

export interface NasaServiceResult {
  total: number;
  featured: NasaAsteroid | null;
  others: Array<{ name: string; pdes: string }>;
  usedAsciiFallback?: boolean;
}

function parseAsteroidDetails(
  data: NasaSbdbResponse | null,
  fallbackName: string,
  fallbackPdes: string
): NasaAsteroid | null {
  const elements = data?.orbit?.elements ?? [];
  const getEl = (name: string) =>
    elements.find((e) => e.name === name)?.value;

  const a = Number(getEl("a"));
  if (!Number.isFinite(a) || a <= 0) return null;

  const e = Number(getEl("e") ?? 0);
  const perDays = Number(getEl("per") ?? 0);
  const periodYears =
    Number.isFinite(perDays) && perDays > 0
      ? Number((perDays / 365.25).toFixed(2))
      : 0;

  const rawDiameter = (data?.phys_par ?? []).find(
    (p) => p.name === "diameter"
  )?.value;
  const diameterNum =
    rawDiameter !== undefined && rawDiameter !== null
      ? Number(rawDiameter)
      : NaN;
  const diameterKm =
    Number.isFinite(diameterNum) && diameterNum > 0
      ? Number(diameterNum.toFixed(2))
      : null;

  const pdes = data?.object?.des || fallbackPdes;

  return {
    name: data?.object?.fullname || fallbackName,
    pdes,
    semiMajorAxisAu: Number(a.toFixed(3)),
    eccentricity: Number.isFinite(e) ? Number(e.toFixed(3)) : 0,
    periodYears,
    diameterKm,
    jplUrl: `https://ssd.jpl.nasa.gov/tools/sbdb_lookup.html#/?sstr=${encodeURIComponent(pdes)}`,
  };
}

async function querySbdbTerm(
  term: string,
  exactRegex: RegExp
): Promise<NasaServiceResult> {
  const url = `https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=${encodeURIComponent(`*${term}*`)}&phys-par=1`;
  const res = await fetchJson<NasaSbdbResponse>(url);

  if (res.status === 404) {
    return { total: 0, featured: null, others: [] };
  }

  if (res.status === 300 && res.data?.list && res.data.list.length > 0) {
    const list = res.data.list;
    const chosen =
      list.find((a) => matchesExactSurname(a.name, exactRegex)) || list[0];

    const detailUrl = `https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=${encodeURIComponent(chosen.pdes)}&phys-par=1`;
    const detailRes = await fetchJson<NasaSbdbResponse>(detailUrl);

    const featured = parseAsteroidDetails(
      detailRes.data,
      chosen.name,
      chosen.pdes
    );

    return {
      total: Number(res.data.count || list.length),
      featured,
      others: list
        .filter((a) => a.pdes !== chosen.pdes)
        .slice(0, 4)
        .map((a) => ({ name: a.name, pdes: a.pdes })),
    };
  }

  if (res.ok && res.data?.object) {
    const pdes = res.data.object.des || term;
    const featured = parseAsteroidDetails(
      res.data,
      res.data.object.fullname || term,
      pdes
    );
    return {
      total: featured ? 1 : 0,
      featured,
      others: [],
    };
  }

  if (!res.ok) {
    throw new Error(`NASA SBDB failed with HTTP ${res.status}`);
  }

  return { total: 0, featured: null, others: [] };
}

export async function fetchAsteroidByPdes(
  pdes: string,
  fallbackName?: string
): Promise<NasaAsteroid | null> {
  const cleanPdes = pdes.trim();
  if (!cleanPdes) return null;

  const detailUrl = `https://ssd-api.jpl.nasa.gov/sbdb.api?sstr=${encodeURIComponent(cleanPdes)}&phys-par=1`;
  const detailRes = await fetchJson<NasaSbdbResponse>(detailUrl);
  if (!detailRes.ok || !detailRes.data) return null;

  return parseAsteroidDetails(
    detailRes.data,
    fallbackName || cleanPdes,
    cleanPdes
  );
}

export async function searchNasaAsteroids(
  surname: ParsedSurname
): Promise<NasaServiceResult> {
  const primary = await querySbdbTerm(surname.queryPlain, surname.exactRegex);
  if (primary.total > 0) {
    return primary;
  }

  if (surname.isCompound) {
    // En apellidos compuestos, los asteroides suelen omitir espacios (ej. Delacruz)
    const compact = await querySbdbTerm(
      surname.queryCompact,
      surname.exactRegex
    );
    if (compact.total > 0) {
      return compact;
    }
  }

  // Fallback ASCII estricto únicamente si el término contiene caracteres no-ASCII (ej. ñ)
  const asciiPlain = toAsciiFallbackQuery(surname.queryPlain);
  if (asciiPlain && asciiPlain !== surname.queryPlain) {
    const asciiRegex = createExactWordRegex(asciiPlain);
    const asciiPrimary = await querySbdbTerm(asciiPlain, asciiRegex);
    if (asciiPrimary.total > 0) {
      return { ...asciiPrimary, usedAsciiFallback: true };
    }

    if (surname.isCompound) {
      const asciiCompact = toAsciiFallbackQuery(surname.queryCompact);
      if (asciiCompact && asciiCompact !== asciiPlain) {
        const asciiCompactRes = await querySbdbTerm(asciiCompact, asciiRegex);
        if (asciiCompactRes.total > 0) {
          return { ...asciiCompactRes, usedAsciiFallback: true };
        }
      }
    }
  }

  return { total: 0, featured: null, others: [] };
}
