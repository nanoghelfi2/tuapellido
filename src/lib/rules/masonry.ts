import type { DossierPayload } from "@/types/dossier";

export type LowerModuleKey =
  | "music"
  | "science"
  | "species"
  | "art"
  | "books"
  | "tv";

export const LOWER_MODULE_ORDER: readonly LowerModuleKey[] = [
  "music",
  "science",
  "species",
  "art",
  "books",
  "tv",
];

/**
 * Estima la altura visual aproximada (en px) de cada módulo del tramo inferior
 * según su contenido real, para balancear de forma determinista las 2 columnas
 * independientes sin depender de mediciones del DOM.
 */
export function estimateLowerModuleWeight(
  key: LowerModuleKey,
  payload: DossierPayload,
): number {
  switch (key) {
    case "music": {
      const count = payload.music.length;
      if (count === 0) return 0;
      return 230 + Math.min(count, 5) * 56;
    }
    case "science": {
      const count = payload.science.papers.length;
      if (count === 0) return 0;
      const visible = Math.min(count, 3);
      const journalsExtra = payload.science.topJournals.length > 0 ? 40 : 0;
      const toggleExtra = count > 3 ? 48 : 0;
      return 110 + journalsExtra + toggleExtra + visible * 115;
    }
    case "species": {
      const count = payload.species.length;
      if (count === 0) return 0;
      return 90 + count * 68;
    }
    case "art": {
      const count = payload.art.length;
      if (count === 0) return 0;
      if (count === 1) return 260;
      return 90 + Math.ceil(count / 2) * 255;
    }
    case "books": {
      const count = payload.books.length;
      if (count === 0) return 0;
      const visible = Math.min(count, 3);
      const toggleExtra = count > 3 ? 48 : 0;
      return 90 + toggleExtra + visible * 102;
    }
    case "tv": {
      const shows = payload.tv.shows.length;
      const people = payload.tv.people.length;
      if (shows + people === 0) return 0;
      const showsWeight =
        shows === 0 ? 0 : shows === 1 ? 115 : Math.ceil(shows / 2) * 115;
      const peopleWeight = people === 0 ? 0 : Math.ceil(people / 2) * 62;
      return 90 + showsWeight + peopleWeight;
    }
  }
}

export interface LowerColumnsPlan {
  leftCol: LowerModuleKey[];
  rightCol: LowerModuleKey[];
  total: number;
}

/**
 * Distribuye de forma determinista los módulos visibles del tramo inferior
 * acumulando cada uno en la columna con menor peso estimado.
 */
export function distributeLowerModules(
  payload: DossierPayload,
): LowerColumnsPlan {
  const leftCol: LowerModuleKey[] = [];
  const rightCol: LowerModuleKey[] = [];
  let leftWeight = 0;
  let rightWeight = 0;

  for (const key of LOWER_MODULE_ORDER) {
    const weight = estimateLowerModuleWeight(key, payload);
    if (weight <= 0) continue;

    if (leftWeight <= rightWeight) {
      leftCol.push(key);
      leftWeight += weight;
    } else {
      rightCol.push(key);
      rightWeight += weight;
    }
  }

  return {
    leftCol,
    rightCol,
    total: leftCol.length + rightCol.length,
  };
}
