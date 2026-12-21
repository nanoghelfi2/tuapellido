import { describe, expect, it } from "vitest";
import { ART_FALLBACK_THRESHOLD } from "./config";
import {
  capItems,
  dedupeItems,
  mergeWithComplement,
  normalizeMergeKey,
  shouldRunArtFallback,
} from "./merge";

interface Item {
  title: string;
  artist: string;
  origin: "primary" | "complement";
}

describe("normalizeMergeKey", () => {
  it("ignora mayúsculas, tildes y puntuación al comparar", () => {
    expect(normalizeMergeKey("Café, Ñandú!", "García")).toBe(
      normalizeMergeKey("cafe ñandu", "garcia")
    );
  });

  it("distingue ítems con partes distintas", () => {
    expect(normalizeMergeKey("A", "B")).not.toBe(normalizeMergeKey("A", "C"));
  });
});

describe("dedupeItems", () => {
  it("conserva la primera aparición y descarta duplicados", () => {
    const items: Item[] = [
      { title: "Obra", artist: "X", origin: "primary" },
      { title: "obra", artist: "x", origin: "complement" },
      { title: "Otra", artist: "X", origin: "complement" },
    ];

    const result = dedupeItems(items, (item) =>
      normalizeMergeKey(item.title, item.artist)
    );

    expect(result).toHaveLength(2);
    expect(result[0].origin).toBe("primary");
  });
});

describe("capItems", () => {
  it("nunca devuelve más de `max` ítems", () => {
    expect(capItems([1, 2, 3, 4], 2)).toEqual([1, 2]);
  });

  it("devuelve lista vacía con máximo negativo", () => {
    expect(capItems([1, 2], -1)).toEqual([]);
  });
});

describe("shouldRunArtFallback (sumatoria acotada de Arte)", () => {
  it("se dispara solo cuando AIC queda por debajo del umbral", () => {
    expect(shouldRunArtFallback(0)).toBe(true);
    expect(shouldRunArtFallback(ART_FALLBACK_THRESHOLD - 1)).toBe(true);
    expect(shouldRunArtFallback(ART_FALLBACK_THRESHOLD)).toBe(false);
    expect(shouldRunArtFallback(5)).toBe(false);
  });
});

describe("mergeWithComplement", () => {
  const getKey = (item: Item) => normalizeMergeKey(item.title, item.artist);

  it("pone primero la fuente primaria y respeta el tope", () => {
    const primary: Item[] = [
      { title: "P1", artist: "A", origin: "primary" },
      { title: "P2", artist: "A", origin: "primary" },
    ];
    const complement: Item[] = [
      { title: "C1", artist: "B", origin: "complement" },
      { title: "C2", artist: "B", origin: "complement" },
      { title: "C3", artist: "B", origin: "complement" },
    ];

    const result = mergeWithComplement({ primary, complement, getKey, max: 3 });

    expect(result.map((i) => i.title)).toEqual(["P1", "P2", "C1"]);
  });

  it("no inventa ítems cuando el complemento está vacío", () => {
    const primary: Item[] = [{ title: "P1", artist: "A", origin: "primary" }];

    const result = mergeWithComplement({
      primary,
      complement: [],
      getKey,
      max: 6,
    });

    expect(result).toEqual(primary);
  });

  it("descarta del complemento lo que ya está en la primaria", () => {
    const primary: Item[] = [{ title: "Igual", artist: "A", origin: "primary" }];
    const complement: Item[] = [
      { title: "igual", artist: "a", origin: "complement" },
    ];

    const result = mergeWithComplement({ primary, complement, getKey, max: 6 });

    expect(result).toHaveLength(1);
    expect(result[0].origin).toBe("primary");
  });
});
