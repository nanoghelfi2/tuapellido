import { describe, expect, it } from "vitest";
import {
  isIndexableSlug,
  isLocallyBlocked,
  NON_SURNAME_SLUGS,
  RESERVED_SLUGS,
} from "@/lib/rules/slugPolicy";

describe("isIndexableSlug", () => {
  it.each([
    "borges",
    "munoz",
    "muñoz",
    "de-la-cruz",
    "garcia-lopez",
    "o-brien",
    "ng",
    "li",
    "sørensen",
    "иванов",
  ])("acepta el apellido %s", (slug) => {
    expect(isIndexableSlug(slug)).toBe(true);
  });

  it.each([...NON_SURNAME_SLUGS, ...RESERVED_SLUGS])(
    "rechaza la ruta %s",
    (slug) => {
      expect(isIndexableSlug(slug)).toBe(false);
      expect(isIndexableSlug(` ${slug.toUpperCase()} `)).toBe(false);
    }
  );

  it.each([
    "",
    "a",
    "12345",
    "wp-admin.php",
    "foo/bar",
    "García",
    "borges-",
    "uno-dos-tres-cuatro",
    "a".repeat(31),
    "de-la",
    "xxxab",
    "qwrtp",
    "hitler",
  ])("rechaza el slug inválido o no canónico %j", (slug) => {
    expect(isIndexableSlug(slug)).toBe(false);
  });

  it("compara la blocklist técnica contra el slug completo, no por token", () => {
    expect(isIndexableSlug("new-garcia")).toBe(true);
  });
});

describe("isLocallyBlocked", () => {
  it("bloquea por token", () => {
    expect(isLocallyBlocked("garcia-hitler")).toBe(true);
    expect(isLocallyBlocked("garcia")).toBe(false);
  });
});
