import { describe, expect, it } from "vitest";
import {
  buildEnieVariants,
  isValidSurnameInput,
  normalizeSurnameInput,
  normalizeText,
  parseSurname,
  safeDecodeSlugSegment,
  toAsciiFallbackQuery,
  toSurnameSlug,
} from "./surname";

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

  it("no matchea apellidos compuestos unidos por guion (Sarmiento-Suárez)", () => {
    const sarmiento = parseSurname("Sarmiento");
    expect(sarmiento?.exactRegex.test(normalizeText("Domingo Faustino Sarmiento"))).toBe(true);
    expect(sarmiento?.exactRegex.test(normalizeText("Sarmiento (Chubut)"))).toBe(true);
    expect(sarmiento?.exactRegex.test(normalizeText("Rodrigo Sarmiento-Suárez"))).toBe(false);
    expect(sarmiento?.exactRegex.test(normalizeText("Suárez-Sarmiento"))).toBe(false);
    expect(sarmiento?.exactRegex.test(normalizeText("Sarmiento-Suárez-Lopez"))).toBe(false);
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

  it("preserva la ñ y separa Muñoz de Munos y Munoz", () => {
    const munozEnie = parseSurname("Muñoz");
    const munos = parseSurname("Munos");
    const munozAscii = parseSurname("Munoz");

    expect(munozEnie?.slug).toBe("muñoz");
    expect(munozEnie?.displayName).toBe("Muñoz");
    expect(munozEnie?.queryPlain).toBe("muñoz");

    expect(munos?.slug).toBe("munos");
    expect(munozAscii?.slug).toBe("munoz");
    expect(munozEnie?.slug).not.toBe(munozAscii?.slug);
    expect(munozEnie?.slug).not.toBe(munos?.slug);

    expect(munozEnie?.exactRegex.test(normalizeText("Juan Muñoz"))).toBe(true);
    expect(munozEnie?.exactRegex.test(normalizeText("Juan Munos"))).toBe(false);
    expect(munozEnie?.exactRegex.test(normalizeText("Juan Munoz"))).toBe(false);
  });

  it("normaliza García y garcia al mismo slug determinista conservando displayName", () => {
    const garciaTilde = parseSurname("García");
    const garciaPlain = parseSurname("garcia");

    expect(garciaTilde?.slug).toBe("garcia");
    expect(garciaTilde?.displayName).toBe("García");
    expect(garciaPlain?.slug).toBe("garcia");
    expect(garciaPlain?.displayName).toBe("Garcia");
    expect(toSurnameSlug("  GARCÍA  ")).toBe("garcia");
  });

  it("normaliza NFC vs NFD y espacios múltiples sin destruir la ñ", () => {
    const nfc = "Mu\u00F1oz";
    const nfd = "Mun\u0303oz";

    expect(normalizeSurnameInput(`   ${nfd}   `)).toBe(nfc);
    expect(toSurnameSlug(nfc)).toBe("muñoz");
    expect(toSurnameSlug(nfd)).toBe("muñoz");
    expect(parseSurname("  De   la   Peña  ")).toMatchObject({
      slug: "de-la-peña",
      displayName: "De la Peña",
      queryPlain: "de la peña",
    });
  });

  it("genera consulta de fallback ASCII únicamente para APIs que exigen ASCII", () => {
    expect(toAsciiFallbackQuery("Muñoz")).toBe("munoz");
    expect(toAsciiFallbackQuery("De la Peña")).toBe("de la pena");
    expect(toAsciiFallbackQuery("Barañao")).toBe("baranao");
    expect(toAsciiFallbackQuery("García")).toBe("garcia");
  });

  it("decodifica segmentos URL con ñ de forma segura y construye variantes con ñ", () => {
    expect(safeDecodeSlugSegment("mu%C3%B1oz")).toBe("muñoz");
    expect(safeDecodeSlugSegment("%E0%A4%A")).toBe("%E0%A4%A");
    expect(buildEnieVariants("munoz")).toEqual(["muñoz"]);
    expect(buildEnieVariants("muñoz")).toEqual([]);
    expect(buildEnieVariants("borges")).toEqual([]);
  });
});
