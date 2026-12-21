import { Badge, BentoCard } from "@/components";
import { Music } from "@/components/icons";
import { DeezerPlayer } from "@/modules/music/components/DeezerPlayer";
import type { MusicTrack } from "@/types/dossier";

export interface MusicModuleProps {
  tracks: MusicTrack[];
  fullWidth?: boolean;
}

export function MusicModule({ tracks, fullWidth = false }: MusicModuleProps) {
  if (tracks.length === 0) {
    return null;
  }

  return (
    <BentoCard
      variant="audio"
      fullWidth={fullWidth}
      title="Música"
      badge={
        <Badge variant="neutral">
          <Music className="h-3.5 w-3.5" />
          <span>{tracks.length} temas</span>
        </Badge>
      }
    >
      <DeezerPlayer tracks={tracks} />
    </BentoCard>
  );
}
