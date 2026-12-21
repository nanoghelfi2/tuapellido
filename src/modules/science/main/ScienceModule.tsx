import { Badge, BentoCard, SourceTag } from "@/components";
import { FlaskConical } from "@/components/icons";
import { SOURCE_LABELS } from "@/lib/rules/config";
import { SciencePapersList } from "@/modules/science/components/SciencePapersList";
import type { DossierPayload } from "@/types/dossier";

export interface ScienceModuleProps {
  science: DossierPayload["science"];
  fullWidth?: boolean;
}

export function ScienceModule({
  science,
  fullWidth = false,
}: ScienceModuleProps) {
  if (science.papers.length === 0) {
    return null;
  }

  return (
    <BentoCard
      fullWidth={fullWidth}
      title="Ciencia y Papers"
      badge={
        <Badge variant="role" tone="indigo" className="gap-1.5">
          <FlaskConical className="h-3.5 w-3.5" />
          <span className="text-tabular">
            {science.totalCitations.toLocaleString("es-AR")} citas
          </span>
        </Badge>
      }
      headerRight={<SourceTag label={SOURCE_LABELS.crossref} />}
    >
      {science.topJournals.length > 0 ? (
        <div className="mb-3.5 flex flex-wrap items-center gap-1.5">
          <span className="meta-text mr-1">Revistas:</span>
          {science.topJournals.slice(0, 3).map((journal) => (
            <Badge key={journal} variant="role" tone="cyan">
              {journal}
            </Badge>
          ))}
        </div>
      ) : null}

      <SciencePapersList papers={science.papers} />
    </BentoCard>
  );
}
