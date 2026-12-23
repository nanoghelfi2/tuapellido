import { MODERATION_TIMEOUT_MS } from "@/lib/rules/config";
import { isLocallyBlocked } from "@/lib/rules/slugPolicy";

export interface ModerationResult {
  allowed: boolean;
  reason: "ok" | "local_blocklist" | "openai_flagged" | "fail_open";
}

interface OpenAiModerationResponse {
  results?: Array<{ flagged?: boolean }>;
}

/**
 * Valida un apellido contra un filtro local rápido y luego contra OpenAI
 * `omni-moderation-latest` (timeout 2,5 s, comportamiento fail-open).
 */
export async function moderateSurname(input: string): Promise<ModerationResult> {
  if (isLocallyBlocked(input)) {
    return { allowed: false, reason: "local_blocklist" };
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    return { allowed: true, reason: "fail_open" };
  }

  try {
    const res = await fetch("https://api.openai.com/v1/moderations", {
      method: "POST",
      signal: AbortSignal.timeout(MODERATION_TIMEOUT_MS),
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "omni-moderation-latest",
        input,
      }),
    });

    if (!res.ok) {
      return { allowed: true, reason: "fail_open" };
    }

    const data = (await res.json().catch(() => null)) as OpenAiModerationResponse | null;
    const flagged = Boolean(data?.results?.[0]?.flagged);

    return flagged
      ? { allowed: false, reason: "openai_flagged" }
      : { allowed: true, reason: "ok" };
  } catch {
    return { allowed: true, reason: "fail_open" };
  }
}
