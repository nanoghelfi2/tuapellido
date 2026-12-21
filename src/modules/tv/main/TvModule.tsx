import { Badge, BentoCard, ExternalLink, SubCard } from "@/components";
import { Tv } from "@/components/icons";
import type { DossierPayload } from "@/types/dossier";

export interface TvModuleProps {
  tv: DossierPayload["tv"];
  fullWidth?: boolean;
}

export function TvModule({ tv, fullWidth = false }: TvModuleProps) {
  const total = tv.shows.length + tv.people.length;
  if (total === 0) {
    return null;
  }

  return (
    <BentoCard
      fullWidth={fullWidth}
      title="TV y Series"
      badge={
        <Badge variant="neutral">
          <Tv className="h-3.5 w-3.5" />
          <span>{total} menciones</span>
        </Badge>
      }
    >
      <div className="flex flex-col gap-4">
        {tv.shows.length > 0 ? (
          <div
            className={`-mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-2 sm:mx-0 sm:grid sm:overflow-visible sm:px-0 sm:pb-0 ${
              tv.shows.length === 1
                ? "sm:grid-cols-1"
                : "sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2"
            }`}
          >
            {tv.shows.map((show) => (
              <SubCard
                key={`${show.name}-${show.year}`}
                className="flex w-[210px] shrink-0 snap-start gap-3 sm:w-auto"
              >
                {show.posterUrl ? (
                  <img
                    src={show.posterUrl}
                    alt={show.name}
                    loading="lazy"
                    decoding="async"
                    className="h-20 w-14 shrink-0 rounded-md object-cover"
                  />
                ) : (
                  <div className="flex h-20 w-14 shrink-0 items-center justify-center rounded-md border border-border-subtle bg-canvas text-xs text-text-muted">
                    TV
                  </div>
                )}

                <div className="flex min-w-0 flex-1 flex-col justify-between">
                  <div>
                    <h3 className="line-clamp-2 text-sm font-bold text-text-primary">
                      {show.name}
                    </h3>
                    <p className="meta-text mt-0.5">
                      {show.year} · {show.language}
                    </p>
                  </div>
                  <ExternalLink href={show.url} className="mt-1 text-xs">
                    TVMaze
                  </ExternalLink>
                </div>
              </SubCard>
            ))}
          </div>
        ) : null}

        {tv.people.length > 0 ? (
          <div className="flex flex-wrap gap-2.5">
            {tv.people.map((person) => (
              <SubCard
                key={person.url}
                className="flex items-center gap-2.5 py-2 pr-3 pl-2"
              >
                {person.imageUrl ? (
                  <img
                    src={person.imageUrl}
                    alt={person.name}
                    loading="lazy"
                    decoding="async"
                    className="h-9 w-9 rounded-full object-cover"
                  />
                ) : (
                  <div className="flex h-9 w-9 items-center justify-center rounded-full bg-canvas text-xs font-bold text-indigo-bright">
                    {person.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-text-primary">
                    {person.name}
                  </p>
                  <p className="text-[11px] text-text-muted">{person.country}</p>
                </div>
                <ExternalLink href={person.url} className="ml-1 text-xs">
                  Ver
                </ExternalLink>
              </SubCard>
            ))}
          </div>
        ) : null}
      </div>
    </BentoCard>
  );
}
