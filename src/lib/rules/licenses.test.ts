import { describe, expect, it } from "vitest";
import {
  isOpenAccessLabel,
  isOpenLicenseUrl,
  stableNumericId,
} from "./licenses";

describe("isOpenLicenseUrl", () => {
  it("acepta CC0 y dominio público (Mark)", () => {
    expect(isOpenLicenseUrl("http://creativecommons.org/publicdomain/zero/1.0/")).toBe(true);
    expect(isOpenLicenseUrl("http://creativecommons.org/publicdomain/mark/1.0/")).toBe(true);
  });

  it("rechaza licencias con restricciones o ausentes", () => {
    expect(isOpenLicenseUrl("http://creativecommons.org/licenses/by-nc/4.0/")).toBe(false);
    expect(isOpenLicenseUrl(undefined)).toBe(false);
  });
});

describe("isOpenAccessLabel", () => {
  it("acepta CC0 y Public Domain", () => {
    expect(isOpenAccessLabel("CC0")).toBe(true);
    expect(isOpenAccessLabel("Public Domain")).toBe(true);
  });

  it("rechaza accesos condicionados", () => {
    expect(isOpenAccessLabel("Usage Conditions Apply")).toBe(false);
    expect(isOpenAccessLabel(null)).toBe(false);
  });
});

describe("stableNumericId", () => {
  it("es determinista y distinto para valores distintos", () => {
    expect(stableNumericId("itunes:1")).toBe(stableNumericId("itunes:1"));
    expect(stableNumericId("itunes:1")).not.toBe(stableNumericId("itunes:2"));
  });

  it("devuelve un entero no negativo de 32 bits", () => {
    const value = stableNumericId("europeana:/9200/abc");
    expect(Number.isInteger(value)).toBe(true);
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThanOrEqual(0xffffffff);
  });
});
