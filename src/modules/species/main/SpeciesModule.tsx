import { Badge, BentoCard, ExternalLink, SubCard } from "@/components";
import { Leaf } from "@/components/icons";
import type { GbifSpecies } from "@/types/dossier";

export interface SpeciesModuleProps {
  species: GbifSpecies[];
}

export function SpeciesModule({ species }: SpeciesModuleProps) {
  if (species.length === 0) {
    return null;
  }

  return (
    <BentoCard
      title="Biología y Especies"
      className="border-emerald-900/50 bg-[#0D1614]"
      badge={
        <Badge variant="neutral">
          <Leaf className="h-3.5 w-3.5 text-emerald-400" />
          <span>{species.length} especies</span>
        </Badge>
      }
    >
      <ul className="flex flex-col gap-2.5">
        {species.map((item) => (
          <li key={item.key}>
            <SubCard className="flex items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold italic text-text-primary">
                  {item.scientificName}
                </p>
                <p className="mt-0.5 text-xs text-text-secondary">
                  {item.kingdomLabel}
                </p>
                {item.taxonomy ? (
                  <p className="meta-text mt-1 truncate">{item.taxonomy}</p>
                ) : null}
              </div>
              <ExternalLink href={item.url} className="shrink-0 text-xs">
                GBIF
              </ExternalLink>
            </SubCard>
          </li>
        ))}
      </ul>
    </BentoCard>
  );
}
