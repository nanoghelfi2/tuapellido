"use client";

import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { useEffect, useRef, useState } from "react";
import { Layers } from "@/components/icons";
import type { WorldPlace } from "@/types/dossier";

type TileMode = "dark" | "satellite";

const TILE_CONFIG: Record<TileMode, { url: string; attribution: string }> = {
  dark: {
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
    attribution: "&copy; OpenStreetMap &copy; CARTO",
  },
  satellite: {
    url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
    attribution: "&copy; OpenStreetMap &copy; CARTO &copy; Esri",
  },
};

export interface WorldMapProps {
  places: WorldPlace[];
  selectedPlaceId: string | null;
  onSelectPlace: (id: string) => void;
}

export default function WorldMap({
  places,
  selectedPlaceId,
  onSelectPlace,
}: WorldMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersRef = useRef<Map<string, L.CircleMarker>>(new Map());

  const [tileMode, setTileMode] = useState<TileMode>("dark");
  const [interactive, setInteractive] = useState(false);

  // Inicializar mapa Leaflet
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const first = places[0];
    const map = L.map(container, {
      center: first ? [first.coords.lat, first.coords.lon] : [20, 0],
      zoom: first ? 4 : 2,
      scrollWheelZoom: false,
      dragging: false,
      touchZoom: false,
    });

    const initialLayer = L.tileLayer(TILE_CONFIG.dark.url, {
      attribution: TILE_CONFIG.dark.attribution,
      maxZoom: 18,
    }).addTo(map);

    mapRef.current = map;
    tileLayerRef.current = initialLayer;

    const markerMap = markersRef.current;
    const bounds = L.latLngBounds([]);

    places.forEach((place) => {
      const marker = L.circleMarker([place.coords.lat, place.coords.lon], {
        radius: 7,
        fillColor: "#F43F5E",
        color: "#FFFFFF",
        weight: 1.5,
        opacity: 1,
        fillOpacity: 0.9,
      })
        .addTo(map)
        .bindPopup(
          `<strong>${place.name}</strong><br/><span>${place.location}</span>`
        );

      marker.on("click", () => onSelectPlace(place.id));
      markerMap.set(place.id, marker);
      bounds.extend([place.coords.lat, place.coords.lon]);
    });

    if (places.length > 1 && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [36, 36], maxZoom: 6 });
    }

    return () => {
      markerMap.clear();
      map.remove();
      mapRef.current = null;
      tileLayerRef.current = null;
    };
  }, [onSelectPlace, places]);

  // Cambiar capa (CARTO Dark Matter <-> Esri Satélite)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const cfg = TILE_CONFIG[tileMode];
    tileLayerRef.current = L.tileLayer(cfg.url, {
      attribution: cfg.attribution,
      maxZoom: 18,
    }).addTo(map);
  }, [tileMode]);

  // Habilitar / deshabilitar interacción para evitar trampa de scroll en móvil
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (interactive) {
      map.dragging.enable();
      map.touchZoom.enable();
      map.scrollWheelZoom.enable();
    } else {
      map.dragging.disable();
      map.touchZoom.disable();
      map.scrollWheelZoom.disable();
    }
  }, [interactive]);

  // Enfocar lugar seleccionado
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPlaceId) return;

    const place = places.find((p) => p.id === selectedPlaceId);
    const marker = markersRef.current.get(selectedPlaceId);
    if (place && marker) {
      map.flyTo([place.coords.lat, place.coords.lon], Math.max(map.getZoom(), 7), {
        duration: 0.6,
      });
      marker.openPopup();
    }
  }, [places, selectedPlaceId]);

  return (
    <div className="relative h-[300px] w-full overflow-hidden rounded-2xl border border-border-subtle bg-canvas lg:h-[380px]">
      <div ref={containerRef} className="h-full w-full" />

      {/* Switch Dark Matter / Satélite */}
      <div className="absolute top-3 right-3 z-[400] inline-flex rounded-full border border-border-subtle bg-canvas/90 p-0.5 backdrop-blur-sm">
        <button
          type="button"
          onClick={() => setTileMode("dark")}
          aria-pressed={tileMode === "dark"}
          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold transition ${
            tileMode === "dark"
              ? "bg-surface-elevated text-text-primary"
              : "text-text-muted hover:text-text-primary"
          }`}
        >
          <Layers className="h-3 w-3" />
          <span>Oscuro</span>
        </button>
        <button
          type="button"
          onClick={() => setTileMode("satellite")}
          aria-pressed={tileMode === "satellite"}
          className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
            tileMode === "satellite"
              ? "bg-surface-elevated text-text-primary"
              : "text-text-muted hover:text-text-primary"
          }`}
        >
          Satélite
        </button>
      </div>

      {/* Protección anti-trampa de scroll en móvil */}
      {!interactive ? (
        <button
          type="button"
          onClick={() => setInteractive(true)}
          className="absolute inset-x-0 bottom-3 z-[400] mx-auto w-fit rounded-full border border-border-subtle bg-canvas/90 px-3.5 py-1.5 text-xs font-semibold text-text-primary shadow-lg backdrop-blur-sm transition hover:border-indigo-bright/60"
        >
          Tocar para interactuar con el mapa
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setInteractive(false)}
          className="absolute bottom-3 left-3 z-[400] rounded-full border border-border-subtle bg-canvas/90 px-3 py-1 text-xs font-medium text-text-muted backdrop-blur-sm transition hover:text-text-primary"
        >
          Bloquear scroll
        </button>
      )}
    </div>
  );
}
