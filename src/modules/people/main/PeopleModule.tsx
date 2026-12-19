import { Badge, BentoCard, ExternalLink, SubCard } from "@/components";
import { Users } from "@/components/icons";
import type { WikidataEntity } from "@/types/dossier";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export interface PeopleModuleProps {
  people: WikidataEntity[];
}

export function PeopleModule({ people }: PeopleModuleProps) {
  if (people.length === 0) {
    return null;
  }

  return (
    <BentoCard
      fullWidth
      title="Personas y Famosos"
      badge={
        <Badge variant="neutral">
          <Users className="h-3.5 w-3.5" />
          <span>{people.length} perfiles</span>
        </Badge>
      }
    >
      <div className="-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 sm:pb-0 lg:grid-cols-3">
        {people.map((person) => (
          <SubCard
            key={person.id}
            className="flex w-[260px] shrink-0 snap-start flex-col justify-between gap-3 sm:w-auto"
          >
            <div className="flex items-start gap-3">
              {person.imageUrl ? (
                <img
                  src={person.imageUrl}
                  alt={person.name}
                  loading="lazy"
                  decoding="async"
                  className="h-12 w-12 shrink-0 rounded-xl object-cover"
                />
              ) : (
                <div
                  aria-hidden="true"
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-border-subtle bg-canvas text-sm font-bold text-indigo-bright"
                >
                  {getInitials(person.name)}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-bold text-text-primary">
                  {person.name}
                </h3>
                <p className="mt-1 line-clamp-3 text-xs leading-relaxed text-text-secondary">
                  {person.description || "Figura registrada en Wikidata"}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-border-subtle/70 pt-2.5">
              <span className="meta-text text-tabular">
                {person.sitelinks} artículos
              </span>
              <ExternalLink href={person.url} className="text-xs">
                {person.url.includes("wikipedia.org") ? "Wikipedia" : "Wikidata"}
              </ExternalLink>
            </div>
          </SubCard>
        ))}
      </div>
    </BentoCard>
  );
}
