import type {
  ArtWork,
  BookItem,
  GbifSpecies,
  ModuleKey,
  MusicTrack,
  NasaAsteroid,
  SciencePaper,
  SlotStatus,
  TvPerson,
  TvShow,
  WikidataEntity,
  WorldPlace,
} from "@/types/dossier";

export const STORY_SLIDE_IDS = [
  "cover",
  "slide-2",
  "slide-3",
  "slide-4",
  "slide-5",
] as const;

export type StorySlideId = (typeof STORY_SLIDE_IDS)[number];

export type StoryContentSlideId = Exclude<StorySlideId, "cover">;

export interface StorySlideDescriptor {
  id: StorySlideId;
  order: number;
  title: string;
  subtitle: string;
  badge: string;
}

export interface StoryStatItem {
  module: ModuleKey;
  label: string;
  value: string;
}

export interface StoryCoverData {
  badge: string;
  stats: StoryStatItem[];
}

export type StorySection =
  | {
      kind: "people";
      items: WikidataEntity[];
      total: number;
      expanded: boolean;
    }
  | {
      kind: "places";
      items: WorldPlace[];
      mapPoints: Array<{ lat: number; lon: number }>;
      countries: string[];
      total: number;
      expanded: boolean;
    }
  | {
      kind: "music";
      items: MusicTrack[];
      total: number;
      expanded: boolean;
    }
  | {
      kind: "books";
      items: BookItem[];
      total: number;
      expanded: boolean;
    }
  | {
      kind: "art";
      items: ArtWork[];
      total: number;
      expanded: boolean;
    }
  | {
      kind: "asteroid";
      slot: SlotStatus<NasaAsteroid>;
      expanded: boolean;
    }
  | {
      kind: "science";
      items: SciencePaper[];
      totalPapers: number;
      totalCitations: number;
      topJournals: string[];
      expanded: boolean;
    }
  | {
      kind: "species";
      items: GbifSpecies[];
      total: number;
      expanded: boolean;
    }
  | {
      kind: "tv";
      shows: TvShow[];
      people: TvPerson[];
      total: number;
      expanded: boolean;
    };

export interface StoryContentSlide {
  id: StoryContentSlideId;
  sections: StorySection[];
}

export interface StoryPackPlan {
  displayName: string;
  slides: StorySlideDescriptor[];
  cover: StoryCoverData | null;
  contentSlides: StoryContentSlide[];
}
