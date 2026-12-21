import { describe, expect, it } from "vitest";
import {
  pickNextSurpriseSlug,
  SURPRISE_SURNAMES,
} from "@/modules/search/application/surprisePool";

describe("surprisePool", () => {
  it("contiene una semilla curada con slugs normalizados sin duplicados", () => {
    expect(SURPRISE_SURNAMES.length).toBeGreaterThanOrEqual(30);
    const unique = new Set(SURPRISE_SURNAMES);
    expect(unique.size).toBe(SURPRISE_SURNAMES.length);
  });

  it("recorre todo el pool sin repetir ningún apellido en la misma ronda", () => {
    const pool = ["borges", "garcia", "cortazar", "sarmiento"];
    let visited: string[] = [];
    const seen: string[] = [];

    for (let i = 0; i < pool.length; i++) {
      const { slug, nextVisited } = pickNextSurpriseSlug(pool, visited, () => 0);
      seen.push(slug);
      visited = nextVisited;
    }

    expect(new Set(seen).size).toBe(pool.length);
    expect(visited).toHaveLength(pool.length);
  });

  it("al reiniciar tras completar la ronda evita repetir el último slug visitado", () => {
    const pool = ["borges", "garcia", "cortazar"];
    const visited = ["borges", "garcia", "cortazar"];

    const { slug, nextVisited } = pickNextSurpriseSlug(pool, visited, () => 0);

    expect(slug).not.toBe("cortazar");
    expect(nextVisited).toEqual([slug]);
  });

  it("soporta un pool de un único elemento sin fallar", () => {
    const { slug, nextVisited } = pickNextSurpriseSlug(["borges"], ["borges"]);
    expect(slug).toBe("borges");
    expect(nextVisited).toEqual(["borges"]);
  });
});
