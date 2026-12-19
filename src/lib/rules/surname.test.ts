import { describe, expect, it } from "vitest";
import { isValidSurnameInput, normalizeText, parseSurname } from "./surname";

describe("parseSurname", () => {
  it("parsea apellidos simples como Ghelfi y Borges", () => {
    const ghelfi = parseSurname("  ghelfi ");
    expect(ghelfi).not.toBeNull();
    expect(ghelfi).toMatchObject({
      raw: "ghelfi",
      slug: "ghelfi",
      displayName: "Ghelfi",
      queryPlain: "ghelfi",
      queryExactPhrase: "ghelfi",
      queryCompact: "ghelfi",
      isCompound: false,
      tokens: ["ghelfi"],
      coreTokens: ["ghelfi"],
    });
    expect(ghelfi?.exactRegex.test(normalizeText("Villa Ghelfi"))).toBe(true);
    expect(ghelfi?.exactRegex.test(normalizeText("Ghelfini"))).toBe(false);

    const borges = parseSurname("BORGES");
    expect(borges?.slug).toBe("borges");
    expect(borges?.displayName).toBe("Borges");
  });

  it("normaliza tildes manteniendo displayName correcto (Pérez)", () => {
    const perez = parseSurname("pérez");
    expect(perez).not.toBeNull();
    expect(perez).toMatchObject({
      slug: "perez",
      displayName: "Pérez",
      queryPlain: "perez",
      queryCompact: "perez",
      isCompound: false,
      tokens: ["perez"],
      coreTokens: ["perez"],
    });
    expect(perez?.exactRegex.test(normalizeText("Juan Pérez"))).toBe(true);
  });

  it("respeta partículas en minúscula en apellidos compuestos (De la Cruz)", () => {
    const deLaCruz = parseSurname("de la cruz");
    expect(deLaCruz).not.toBeNull();
    expect(deLaCruz).toMatchObject({
      slug: "de-la-cruz",
      displayName: "De la Cruz",
      queryPlain: "de la cruz",
      queryExactPhrase: '"de la cruz"',
      queryCompact: "delacruz",
      isCompound: true,
      tokens: ["de", "la", "cruz"],
      coreTokens: ["cruz"],
    });
    expect(
      deLaCruz?.exactRegex.test(normalizeText("Sor Juana Inés de la Cruz"))
    ).toBe(true);
  });

  it("maneja apóstrofes en displayName y slug (O'Connor)", () => {
    const oconnor = parseSurname("o'connor");
    expect(oconnor).not.toBeNull();
    expect(oconnor).toMatchObject({
      slug: "o-connor",
      displayName: "O'Connor",
      queryPlain: "o'connor",
      queryCompact: "oconnor",
      isCompound: false,
      tokens: ["o'connor"],
    });
  });

  it("rechaza entradas inválidas (números, corto, 4 palabras, símbolos, vacío)", () => {
    expect(parseSurname("")).toBeNull();
    expect(parseSurname("a")).toBeNull();
    expect(parseSurname("12345")).toBeNull();
    expect(parseSurname("Ghelfi!")).toBeNull();
    expect(parseSurname("De la Rosa Perez")).toBeNull();
    expect(parseSurname("---")).toBeNull();
    expect(isValidSurnameInput("a".repeat(31))).toBe(false);
  });
});
