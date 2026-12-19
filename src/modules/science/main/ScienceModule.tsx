import { Badge, BentoCard, ExternalLink, SubCard } from "@/components";
import { FlaskConical } from "@/components/icons";
import type { DossierPayload } from "@/types/dossier";

export interface ScienceModuleProps {
  science: DossierPayload["science"];
}

export function ScienceModule({ science }: ScienceModuleProps) {
  if (science.papers.length === 0) {
    return null;
  }

  return (
    <BentoCard
      title="Ciencia y Papers"
      badge={
        <Badge variant="role" tone="indigo" className="gap-1.5">
          <FlaskConical className="h-3.5 w-3.5" />
          <span className="text-tabular">
            {science.totalCitations.toLocaleString("es-AR")} citas
          </span>
        </Badge>
      }
    >
      {science.topJournals.length > 0 ? (
        <div className="mb-4 flex flex-wrap items-center gap-1.5">
          <span className="meta-text mr-1">Revistas destacadas:</span>
          {science.topJournals.map((journal) => (
            <Badge key={journal} variant="role" tone="cyan">
              {journal}
            </Badge>
          ))}
        </div>
      ) : null}

      <ul className="flex flex-col gap-2.5">
        {science.papers.map((paper) => (
          <li key={paper.doi}>
            <SubCard className="flex flex-col gap-2">
              <p className="text-sm font-semibold leading-snug text-text-primary">
                {paper.title}
              </p>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
                <span>
                  {paper.author} · {paper.journal} ({paper.year})
                </span>
                <div className="flex items-center gap-3">
                  <span className="font-mono font-semibold text-indigo-bright text-tabular">
                    {paper.citations.toLocaleString("es-AR")} citas
                  </span>
                  <ExternalLink href={paper.url} className="text-xs">
                    DOI
                  </ExternalLink>
                </div>
              </div>
            </SubCard>
          </li>
        ))}
      </ul>
    </BentoCard>
  );
}
