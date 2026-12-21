import { Badge, BentoCard, ExternalLink, SubCard } from "@/components";
import { Users } from "@/components/icons";
import type { WikidataEntity } from "@/types/dossier";

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function splitPeopleHierarchy(people: WikidataEntity[]): {
  featured: WikidataEntity[];
  rest: WikidataEntity[];
} {
  if (people.length <= 3) {
    return { featured: people, rest: [] };
  }

  const featuredCount = 3;
  const withImage = people.filter((person) => Boolean(person.imageUrl));
  const featuredIds = new Set<string>();

  for (const person of withImage) {
    if (featuredIds.size >= featuredCount) break;
    featuredIds.add(person.id);
  }

  for (const person of people) {
    if (featuredIds.size >= featuredCount) break;
    featuredIds.add(person.id);
  }

  const featured = people.filter((p) => featuredIds.has(p.id));
  const rest = people.filter((p) => !featuredIds.has(p.id));
  return { featured, rest };
}

function FeaturedPersonCard({ person }: { person: WikidataEntity }) {
  return (
    <SubCard className="flex h-full flex-col justify-between gap-4 p-4 sm:p-5">
      <div className="flex items-start gap-3.5">
        {person.imageUrl ? (
          <img
            src={person.imageUrl}
            alt={person.name}
            loading="lazy"
            decoding="async"
            className="h-16 w-16 shrink-0 rounded-2xl border border-border-subtle object-cover sm:h-[72px] sm:w-[72px]"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-border-subtle bg-canvas text-base font-bold text-indigo-bright sm:h-[72px] sm:w-[72px]"
          >
            {getInitials(person.name)}
          </div>
        )}

        <div className="min-w-0 flex-1">
          <h3 className="text-base font-bold leading-snug text-text-primary break-words">
            {person.name}
          </h3>
          <p className="mt-1.5 line-clamp-3 text-xs leading-relaxed text-text-secondary sm:text-[13px]">
            {person.description || "Figura registrada en Wikidata"}
          </p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border-subtle/70 pt-3">
        <span className="meta-text text-tabular">
          {person.sitelinks} artículos
        </span>
        <ExternalLink href={person.url} className="text-xs">
          {person.url.includes("wikipedia.org") ? "Wikipedia" : "Wikidata"}
        </ExternalLink>
      </div>
    </SubCard>
  );
}

function FlatPersonRow({ person }: { person: WikidataEntity }) {
  return (
    <a
      href={person.url}
      target="_blank"
      rel="noopener noreferrer"
      className="group flex min-w-0 items-center gap-3 border-b border-border-subtle/50 px-2.5 py-3 transition-colors hover:bg-surface-elevated/40"
    >
      {person.imageUrl ? (
        <img
          src={person.imageUrl}
          alt={person.name}
          loading="lazy"
          decoding="async"
          className="h-8 w-8 shrink-0 rounded-full object-cover"
        />
      ) : (
        <span
          aria-hidden="true"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-elevated text-[11px] font-bold text-indigo-bright"
        >
          {getInitials(person.name)}
        </span>
      )}

      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold text-text-primary group-hover:text-indigo-bright">
          {person.name}
        </span>
        <span className="block truncate text-xs text-text-muted">
          {person.description || "Figura registrada en Wikidata"}
        </span>
      </span>

      <span className="flex shrink-0 items-center gap-1.5 pl-2 font-mono text-xs text-text-secondary text-tabular">
        <span>{person.sitelinks}</span>
        <span
          aria-hidden="true"
          className="text-indigo-bright/90 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-indigo-bright"
        >
          ↗
        </span>
      </span>
    </a>
  );
}

export interface PeopleModuleProps {
  people: WikidataEntity[];
}

export function PeopleModule({ people }: PeopleModuleProps) {
  if (people.length === 0) {
    return null;
  }

  const { featured, rest } = splitPeopleHierarchy(people);

  const featuredGridClass =
    featured.length === 1
      ? "grid grid-cols-1"
      : featured.length === 2
        ? "grid grid-cols-1 gap-3.5 md:grid-cols-2"
        : "grid grid-cols-1 gap-3.5 md:grid-cols-2 lg:grid-cols-3";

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
      <div className="flex flex-col gap-5">
        <div className={featuredGridClass}>
          {featured.map((person) => (
            <FeaturedPersonCard key={person.id} person={person} />
          ))}
        </div>

        {rest.length > 0 ? (
          <div className="grid grid-cols-1 gap-x-6 border-t border-border-subtle/60 pt-2 sm:grid-cols-2">
            {rest.map((person) => (
              <FlatPersonRow key={person.id} person={person} />
            ))}
          </div>
        ) : null}
      </div>
    </BentoCard>
  );
}
