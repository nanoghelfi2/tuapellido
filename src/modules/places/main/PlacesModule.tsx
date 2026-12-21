"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { Badge, BentoCard, ExternalLink, SubCard } from "@/components";
import { Globe, MapPin } from "@/components/icons";
import type { WorldPlace } from "@/types/dossier";

const WorldMap = dynamic(
  () => import("@/modules/places/components/WorldMap"),
  {
    ssr: false,
    loading: () => (
      <div
        aria-busy="true"
        className="flex h-[300px] w-full items-center justify-center rounded-2xl border border-border-subtle bg-canvas text-xs text-text-muted lg:h-[380px]"
      >
        Cargando mapa mundial...
      </div>
    ),
  }
);

export interface PlacesModuleProps {
  places: WorldPlace[];
  countriesCount: number;
}

export function PlacesModule({ places, countriesCount }: PlacesModuleProps) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (places.length === 0) {
    return null;
  }

  return (
    <BentoCard
      fullWidth
      title="Lugares en el mundo"
      badge={
        <Badge variant="role" tone="indigo" className="gap-1.5">
          <Globe className="h-3.5 w-3.5" />
          <span>
            {places.length} {places.length === 1 ? "lugar" : "lugares"}
            {countriesCount > 0
              ? ` · ${countriesCount} ${countriesCount === 1 ? "país" : "países"}`
              : ""}
          </span>
        </Badge>
      }
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <WorldMap
            places={places}
            selectedPlaceId={selectedId}
            onSelectPlace={setSelectedId}
          />
        </div>

        <ul className="flex max-h-[380px] flex-col gap-2.5 overflow-y-auto pr-1 lg:col-span-5">
          {places.map((place) => {
            const isSelected = place.id === selectedId;
            return (
              <li key={place.id}>
                <SubCard
                  className={
                    isSelected
                      ? "border-coral/70 bg-surface-elevated"
                      : "hover:border-border-subtle/90"
                  }
                >
                  <div className="flex items-start justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setSelectedId(place.id)}
                      className="min-w-0 flex-1 text-left"
                    >
                      <p className="flex items-center gap-1.5 text-sm font-bold text-text-primary">
                        <MapPin className="h-3.5 w-3.5 shrink-0 text-coral" />
                        <span className="truncate">{place.name}</span>
                      </p>
                      <p
                        title={place.category}
                        className="mt-0.5 truncate text-xs text-text-secondary"
                      >
                        {place.category}
                      </p>
                      <p
                        title={place.location}
                        className="meta-text mt-0.5 truncate"
                      >
                        {place.location}
                      </p>
                    </button>

                    <ExternalLink
                      href={place.streetViewUrl}
                      className="shrink-0 whitespace-nowrap text-xs"
                    >
                      Street View
                    </ExternalLink>
                  </div>
                </SubCard>
              </li>
            );
          })}
        </ul>
      </div>
    </BentoCard>
  );
}
