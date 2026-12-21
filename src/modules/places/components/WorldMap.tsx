"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import {
  LngLatBounds,
  Map as MapLibreMap,
  Marker,
  Popup,
  setWorkerUrl,
} from "maplibre-gl";
import { useEffect, useRef, useState } from "react";
import type { WorldPlace } from "@/types/dossier";

setWorkerUrl("/maplibre-gl-worker.mjs");

const OPENFREEMAP_DARK_STYLE = "https://tiles.openfreemap.org/styles/dark";

function createMarkerElement(placeName: string): HTMLButtonElement {
  const el = document.createElement("button");
  el.type = "button";
  el.setAttribute("aria-label", placeName);
  el.style.width = "14px";
  el.style.height = "14px";
  el.style.borderRadius = "9999px";
  el.style.backgroundColor = "#F43F5E";
  el.style.border = "2px solid #FFFFFF";
  el.style.boxShadow = "0 0 0 3px rgba(244, 63, 94, 0.28)";
  el.style.cursor = "pointer";
  el.style.padding = "0";
  return el;
}

function createPopupContent(place: WorldPlace): HTMLDivElement {
  const wrapper = document.createElement("div");
  wrapper.style.color = "#0B0C0F";
  wrapper.style.fontSize = "12px";
  wrapper.style.lineHeight = "1.4";

  const title = document.createElement("strong");
  title.textContent = place.name;
  title.style.display = "block";

  const location = document.createElement("span");
  location.textContent = place.location;
  location.style.color = "#334155";

  wrapper.append(title, location);
  return wrapper;
}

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
  const mapRef = useRef<MapLibreMap | null>(null);
  const markersRef = useRef<Map<string, Marker>>(new Map());
  const onSelectPlaceRef = useRef(onSelectPlace);

  const [interactive, setInteractive] = useState(false);

  useEffect(() => {
    onSelectPlaceRef.current = onSelectPlace;
  }, [onSelectPlace]);

  // Inicializar mapa MapLibre GL JS con OpenFreeMap (modo oscuro)
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const first = places[0];
    const map = new MapLibreMap({
      container,
      style: OPENFREEMAP_DARK_STYLE,
      center: first ? [first.coords.lon, first.coords.lat] : [0, 20],
      zoom: first ? 4 : 1.5,
      dragPan: false,
      scrollZoom: false,
      touchZoomRotate: false,
      doubleClickZoom: false,
      attributionControl: { compact: true },
    });

    mapRef.current = map;

    const markerMap = markersRef.current;
    const bounds = new LngLatBounds();

    places.forEach((place) => {
      const el = createMarkerElement(place.name);
      const popup = new Popup({ offset: 12 }).setDOMContent(
        createPopupContent(place)
      );

      el.addEventListener("click", () => {
        onSelectPlaceRef.current(place.id);
      });

      const marker = new Marker({ element: el })
        .setLngLat([place.coords.lon, place.coords.lat])
        .setPopup(popup)
        .addTo(map);

      markerMap.set(place.id, marker);
      bounds.extend([place.coords.lon, place.coords.lat]);
    });

    const fitAllPlaces = () => {
      if (places.length > 1 && !bounds.isEmpty()) {
        map.fitBounds(bounds, { padding: 48, maxZoom: 12, duration: 0 });
      }
    };

    fitAllPlaces();

    map.on("load", () => {
      map.resize();
      fitAllPlaces();
    });

    return () => {
      markerMap.forEach((marker) => marker.remove());
      markerMap.clear();
      map.remove();
      mapRef.current = null;
    };
  }, [places]);

  // Habilitar / deshabilitar interacción para evitar trampa de scroll en móvil
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (interactive) {
      map.dragPan.enable();
      map.touchZoomRotate.enable();
      map.scrollZoom.enable();
      map.doubleClickZoom.enable();
    } else {
      map.dragPan.disable();
      map.touchZoomRotate.disable();
      map.scrollZoom.disable();
      map.doubleClickZoom.disable();
    }
  }, [interactive]);

  // Enfocar lugar seleccionado
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !selectedPlaceId) return;

    const place = places.find((p) => p.id === selectedPlaceId);
    const marker = markersRef.current.get(selectedPlaceId);
    if (place && marker) {
      map.flyTo({
        center: [place.coords.lon, place.coords.lat],
        zoom: Math.max(map.getZoom(), 7),
        duration: 600,
      });

      markersRef.current.forEach((otherMarker, id) => {
        const otherPopup = otherMarker.getPopup();
        if (id !== selectedPlaceId && otherPopup?.isOpen()) {
          otherMarker.togglePopup();
        }
      });

      const popup = marker.getPopup();
      if (popup && !popup.isOpen()) {
        marker.togglePopup();
      }
    }
  }, [places, selectedPlaceId]);

  return (
    <div className="relative h-[300px] w-full overflow-hidden rounded-2xl border border-border-subtle bg-canvas lg:h-[380px]">
      <div ref={containerRef} className="h-full w-full" />

      {/* Protección anti-trampa de scroll en móvil */}
      {!interactive ? (
        <button
          type="button"
          onClick={() => setInteractive(true)}
          className="absolute inset-x-0 bottom-3 z-10 mx-auto w-fit rounded-full border border-border-subtle bg-canvas/90 px-3.5 py-1.5 text-xs font-semibold text-text-primary shadow-lg backdrop-blur-sm transition hover:border-indigo-bright/60"
        >
          Tocar para interactuar con el mapa
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setInteractive(false)}
          className="absolute bottom-3 left-3 z-10 rounded-full border border-border-subtle bg-canvas/90 px-3 py-1 text-xs font-medium text-text-muted backdrop-blur-sm transition hover:text-text-primary"
        >
          Bloquear scroll
        </button>
      )}
    </div>
  );
}
