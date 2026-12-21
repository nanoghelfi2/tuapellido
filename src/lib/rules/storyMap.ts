export interface MapPoint {
  lat: number;
  lon: number;
}

export interface StaticMapTile {
  url: string;
  left: number;
  top: number;
  size: number;
}

export interface ProjectedMarker {
  x: number;
  y: number;
}

export interface StaticMapLayout {
  zoom: number;
  width: number;
  height: number;
  tiles: StaticMapTile[];
  markers: ProjectedMarker[];
  attribution: string;
}

const TILE_SIZE = 256;
const MIN_ZOOM = 1;
const MAX_ZOOM = 11;
const SINGLE_POINT_ZOOM = 5;

function clampLat(lat: number): number {
  return Math.max(-85.0511, Math.min(85.0511, lat));
}

function clampLon(lon: number): number {
  return Math.max(-180, Math.min(180, lon));
}

/**
 * Proyección Web Mercator (EPSG:3857) a coordenadas de píxel globales para un zoom dado.
 */
export function latLonToWorldPixel(
  lat: number,
  lon: number,
  zoom: number
): { x: number; y: number } {
  const scale = TILE_SIZE * 2 ** zoom;
  const safeLat = clampLat(lat);
  const safeLon = clampLon(lon);
  const rad = (safeLat * Math.PI) / 180;
  const x = ((safeLon + 180) / 360) * scale;
  const y =
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * scale;
  return { x, y };
}

/**
 * Calcula el zoom óptimo (fit-bounds con margen), los tiles XYZ oscuros
 * y las posiciones exactas de todos los marcadores dentro de un viewport width x height.
 */
export function computeStaticMapLayout(
  points: MapPoint[],
  width: number,
  height: number
): StaticMapLayout {
  if (points.length === 0) {
    return {
      zoom: MIN_ZOOM,
      width,
      height,
      tiles: [],
      markers: [],
      attribution: "© OpenStreetMap © CARTO",
    };
  }

  const padX = Math.round(width * 0.14);
  const padY = Math.round(height * 0.18);
  const usableW = Math.max(40, width - padX * 2);
  const usableH = Math.max(40, height - padY * 2);

  let zoom = SINGLE_POINT_ZOOM;

  if (points.length > 1) {
    zoom = MIN_ZOOM;
    for (let z = MAX_ZOOM; z >= MIN_ZOOM; z -= 1) {
      const projected = points.map((p) => latLonToWorldPixel(p.lat, p.lon, z));
      const xs = projected.map((p) => p.x);
      const ys = projected.map((p) => p.y);
      const spanX = Math.max(...xs) - Math.min(...xs);
      const spanY = Math.max(...ys) - Math.min(...ys);

      if (spanX <= usableW && spanY <= usableH) {
        zoom = z;
        break;
      }
    }
  }

  const worldPoints = points.map((p) => latLonToWorldPixel(p.lat, p.lon, zoom));
  const minX = Math.min(...worldPoints.map((p) => p.x));
  const maxX = Math.max(...worldPoints.map((p) => p.x));
  const minY = Math.min(...worldPoints.map((p) => p.y));
  const maxY = Math.max(...worldPoints.map((p) => p.y));

  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  const viewportLeft = centerX - width / 2;
  const viewportTop = centerY - height / 2;

  const maxTileIndex = 2 ** zoom;
  const startTileX = Math.floor(viewportLeft / TILE_SIZE);
  const endTileX = Math.floor((viewportLeft + width) / TILE_SIZE);
  const startTileY = Math.floor(viewportTop / TILE_SIZE);
  const endTileY = Math.floor((viewportTop + height) / TILE_SIZE);

const TILE_SUBDOMAINS = ["a", "b", "c", "d"] as const;

  const tiles: StaticMapTile[] = [];
  for (let ty = startTileY; ty <= endTileY; ty += 1) {
    if (ty < 0 || ty >= maxTileIndex) continue;
    for (let tx = startTileX; tx <= endTileX; tx += 1) {
      const wrappedX = ((tx % maxTileIndex) + maxTileIndex) % maxTileIndex;
      const subdomain =
        TILE_SUBDOMAINS[Math.abs(wrappedX + ty) % TILE_SUBDOMAINS.length];
      tiles.push({
        url: `https://${subdomain}.basemaps.cartocdn.com/rastertiles/voyager/${zoom}/${wrappedX}/${ty}.png`,
        left: Math.round(tx * TILE_SIZE - viewportLeft),
        top: Math.round(ty * TILE_SIZE - viewportTop),
        size: TILE_SIZE,
      });
    }
  }

  const markers: ProjectedMarker[] = worldPoints.map((p) => ({
    x: Math.round(p.x - viewportLeft),
    y: Math.round(p.y - viewportTop),
  }));

  return {
    zoom,
    width,
    height,
    tiles,
    markers,
    attribution: "© OpenStreetMap © CARTO",
  };
}
