import { describe, expect, it } from "vitest";
import { computeStaticMapLayout } from "@/lib/rules/storyMap";

describe("computeStaticMapLayout", () => {
  it("usa un zoom regional intermedio cuando hay un solo punto y lo centra", () => {
    const layout = computeStaticMapLayout(
      [{ lat: -34.6037, lon: -58.3816 }],
      840,
      280
    );

    expect(layout.zoom).toBe(5);
    expect(layout.markers).toHaveLength(1);
    expect(layout.markers[0].x).toBe(420);
    expect(layout.markers[0].y).toBe(140);
    expect(layout.tiles.length).toBeGreaterThan(0);
    expect(layout.tiles[0].url).toContain(
      "basemaps.cartocdn.com/rastertiles/voyager/5/"
    );
  });

  it("hace zoom cercano cuando los puntos están en una misma región y mantiene todos dentro del viewport", () => {
    const layout = computeStaticMapLayout(
      [
        { lat: 45.4642, lon: 9.19 }, // Milán
        { lat: 44.4949, lon: 11.3426 }, // Bolonia
        { lat: 43.7696, lon: 11.2558 }, // Florencia
      ],
      870,
      220
    );

    expect(layout.zoom).toBeGreaterThanOrEqual(5);
    expect(layout.markers).toHaveLength(3);
    for (const marker of layout.markers) {
      expect(marker.x).toBeGreaterThan(0);
      expect(marker.x).toBeLessThan(870);
      expect(marker.y).toBeGreaterThan(0);
      expect(marker.y).toBeLessThan(220);
    }
  });

  it("abre el zoom cuando los puntos están distribuidos en distintos continentes", () => {
    const layout = computeStaticMapLayout(
      [
        { lat: -34.6037, lon: -58.3816 }, // Buenos Aires
        { lat: 40.4168, lon: -3.7038 }, // Madrid
        { lat: 35.6762, lon: 139.6503 }, // Tokio
      ],
      840,
      280
    );

    expect(layout.zoom).toBeLessThanOrEqual(2);
    expect(layout.markers).toHaveLength(3);
  });
});
