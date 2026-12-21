/**
 * Semilla curada de apellidos para "Sorpréndeme".
 * Podés agregar o quitar slugs libremente: la cola de sesión evita repetir
 * apellidos hasta completar el ciclo.
 */
export const SURPRISE_SURNAMES: readonly string[] = [
  // Clásicos rioplatenses e hispanos
  "borges",
  "garcia",
  "cortazar",
  "baranao",
  "sarmiento",
  "favaloro",
  "piazzolla",
  "sabato",
  "cerati",
  "spinetta",
  "belgrano",
  "alfonsin",
  "maradona",
  "messi",
  "cervantes",
  "velazquez",
  "goya",
  "lorca",
  // Regionales y andinos
  "mamani",
  "quispe",
  "condori",
  "chavez",
  "morales",
  "castillo",
  "mendoza",
  "alvarez",
  // Ciencia, arte y hallazgos ricos (asteroides, papers, mapas)
  "curie",
  "darwin",
  "einstein",
  "galileo",
  "newton",
  "tesla",
  "kepler",
  "halley",
  "hubble",
  "gauss",
  "euler",
  "fermi",
  "pasteur",
  "picasso",
  "vivaldi",
  "mozart",
  "ferrari",
  "colombo",
];

export const SURPRISE_STORAGE_KEY = "tuapellido:surprise-history";

/**
 * Elige el próximo slug del pool evitando los ya visitados en la sesión.
 * Si el pool entero ya fue recorrido, reinicia la ronda evitando repetir
 * inmediatamente el último slug visitado.
 */
export function pickNextSurpriseSlug(
  pool: readonly string[],
  visited: readonly string[],
  random: () => number = Math.random
): { slug: string; nextVisited: string[] } {
  if (pool.length === 0) {
    throw new Error("SURPRISE_SURNAMES pool cannot be empty");
  }

  if (pool.length === 1) {
    return { slug: pool[0], nextVisited: [pool[0]] };
  }

  const visitedSet = new Set(visited);
  const remaining = pool.filter((slug) => !visitedSet.has(slug));

  if (remaining.length > 0) {
    const idx = Math.floor(random() * remaining.length);
    const slug = remaining[idx];
    return {
      slug,
      nextVisited: [...visited, slug],
    };
  }

  // Se completó la ronda: reiniciar evitando repetir el último visitado
  const lastVisited = visited[visited.length - 1];
  const candidates = pool.filter((slug) => slug !== lastVisited);
  const idx = Math.floor(random() * candidates.length);
  const slug = candidates[idx];

  return {
    slug,
    nextVisited: [slug],
  };
}

let memoryHistory: string[] = [];

export function readSurpriseHistory(): string[] {
  if (typeof window === "undefined") return memoryHistory;
  try {
    const raw = window.sessionStorage.getItem(SURPRISE_STORAGE_KEY);
    if (!raw) return memoryHistory;
    const parsed: unknown = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      const valid = parsed.filter((v): v is string => typeof v === "string");
      memoryHistory = valid;
      return valid;
    }
  } catch {
    // Fallback a memoria si sessionStorage está bloqueado
  }
  return memoryHistory;
}

export function writeSurpriseHistory(history: string[]): void {
  memoryHistory = history;
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(
      SURPRISE_STORAGE_KEY,
      JSON.stringify(history)
    );
  } catch {
    // Fallback silencioso a memoria
  }
}

export function resetSurpriseMemoryHistory(): void {
  memoryHistory = [];
}
