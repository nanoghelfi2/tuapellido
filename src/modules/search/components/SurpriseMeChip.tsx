"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";
import { Dices } from "@/components/icons";
import {
  pickNextSurpriseSlug,
  readSurpriseHistory,
  SURPRISE_SURNAMES,
  writeSurpriseHistory,
} from "@/modules/search/application/surprisePool";

export interface SurpriseMeChipProps {
  pool?: readonly string[];
}

export function SurpriseMeChip({
  pool = SURPRISE_SURNAMES,
}: SurpriseMeChipProps) {
  const router = useRouter();
  const nextPickRef = useRef<{ slug: string; nextVisited: string[] } | null>(
    null
  );

  const prepareNext = useCallback(() => {
    const visited = readSurpriseHistory();
    const pick = pickNextSurpriseSlug(pool, visited);
    nextPickRef.current = pick;
    router.prefetch(`/${pick.slug}`);
    return pick;
  }, [pool, router]);

  useEffect(() => {
    prepareNext();
  }, [prepareNext]);

  function handleClick() {
    const pick = nextPickRef.current ?? prepareNext();
    writeSurpriseHistory(pick.nextVisited);
    nextPickRef.current = null;
    router.push(`/${pick.slug}`);
  }

  function handleHover() {
    if (nextPickRef.current) {
      router.prefetch(`/${nextPickRef.current.slug}`);
    } else {
      prepareNext();
    }
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      onMouseEnter={handleHover}
      onFocus={handleHover}
      className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-accent-indigo/50 bg-accent-indigo/15 px-3.5 py-1.5 text-xs font-semibold text-accent-indigo-bright transition hover:border-accent-indigo-bright/80 hover:bg-accent-indigo/25 hover:text-text-primary"
    >
      <Dices className="h-3.5 w-3.5" />
      <span>Sorpréndeme</span>
    </button>
  );
}
