import { describe, expect, it } from "vitest";
import {
  findMatchedVariant,
  pickEnglishVernacularName,
  pickSpanishVernacularName,
} from "./enrichment";

describe("pickSpanishVernacularName / pickEnglishVernacularName", () => {
  const names = [
    { vernacularName: "Beetle", language: "eng" },
    { vernacularName: "Escarabajo", language: "spa" },
    { vernacularName: "  ", language: "spa" },
  ];

  it("elige el nombre en español (spa) y omite entradas vacías", () => {
    expect(pickSpanishVernacularName(names)).toBe("Escarabajo");
  });

  it("elige el nombre en inglés para traducirlo cuando no hay español", () => {
    expect(pickEnglishVernacularName([{ vernacularName: "Beetle", language: "eng" }])).toBe(
      "Beetle"
    );
    expect(pickSpanishVernacularName([{ vernacularName: "Beetle", language: "eng" }])).toBeNull();
  });

  it("devuelve null si no hay nombres", () => {
    expect(pickSpanishVernacularName([])).toBeNull();
    expect(pickEnglishVernacularName([])).toBeNull();
  });
});

describe("findMatchedVariant", () => {
  it("rotula la variante latina que produjo el match", () => {
    expect(findMatchedVariant("Carabus borgesii", ["borges", "borgesi", "borgesii"])).toBe(
      "borgesii"
    );
  });

  it("devuelve null si ninguna variante aparece como palabra completa", () => {
    expect(findMatchedVariant("Carabus borgesia", ["borges"])).toBeNull();
  });

  it("normaliza tildes antes de comparar", () => {
    expect(findMatchedVariant("Pérez fly", ["perez"])).toBe("perez");
  });
});
