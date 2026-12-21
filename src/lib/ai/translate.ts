import { SERVICE_TIMEOUT_MS } from "@/lib/rules/config";
import type { DossierPayload } from "@/types/dossier";

export type TranslationProvider = DossierPayload["meta"]["translationProvider"];

export interface TranslationBatchResult {
  translations: Record<string, string>;
  provider: TranslationProvider;
}

const SYSTEM_PROMPT =
  "Traducí al español neutro y conciso los valores del siguiente objeto JSON (descripciones cortas, títulos científicos o nombres comunes de especies). No traduzcas nombres propios de personas ni de lugares. Mantené exactamente las mismas claves y devolvé ÚNICAMENTE un objeto JSON válido, sin explicaciones ni markdown.";

function parseJsonObject(raw: string): Record<string, string> | null {
  const cleaned = raw
    .trim()
    .replace(/^```(?:json)?\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  try {
    const parsed = JSON.parse(cleaned) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return null;
    }

    const result: Record<string, string> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === "string" && v.trim().length > 0) {
        result[k] = v.trim();
      }
    }
    return Object.keys(result).length > 0 ? result : null;
  } catch {
    return null;
  }
}

async function translateWithGemini(
  items: Record<string, string>,
  apiKey: string
): Promise<Record<string, string> | null> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(SERVICE_TIMEOUT_MS),
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [
        {
          role: "user",
          parts: [{ text: `${SYSTEM_PROMPT}\n\n${JSON.stringify(items)}` }],
        },
      ],
      generationConfig: {
        responseMimeType: "application/json",
      },
    }),
  });

  if (!res.ok) return null;

  const data = (await res.json().catch(() => null)) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  } | null;

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text;
  return text ? parseJsonObject(text) : null;
}

async function translateWithOpenAiCompatible(
  url: string,
  apiKey: string,
  model: string,
  items: Record<string, string>,
  extraHeaders?: Record<string, string>
): Promise<Record<string, string> | null> {
  const res = await fetch(url, {
    method: "POST",
    signal: AbortSignal.timeout(SERVICE_TIMEOUT_MS),
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      ...extraHeaders,
    },
    body: JSON.stringify({
      model,
      temperature: 0.1,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: JSON.stringify(items) },
      ],
    }),
  });

  if (!res.ok) return null;

  const data = (await res.json().catch(() => null)) as {
    choices?: Array<{ message?: { content?: string } }>;
  } | null;

  const content = data?.choices?.[0]?.message?.content;
  return content ? parseJsonObject(content) : null;
}

/**
 * Traduce en un único batch JSON los textos pendientes, siguiendo la cascada:
 * Gemini -> Groq -> OpenRouter -> none. Las claves van namespaced según el origen
 * (`wd:` Wikidata, `cr:` títulos de Crossref, `gbif:` nombres comunes; D-034).
 * Si falta una API key en el entorno, salta ese proveedor sin lanzar error.
 * Si todos fallan, devuelve `translations: {}` y el orquestador usa el texto original.
 */
export async function translateFieldsBatch(
  items: Record<string, string>
): Promise<TranslationBatchResult> {
  if (Object.keys(items).length === 0) {
    return { translations: {}, provider: "none" };
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  if (geminiKey) {
    try {
      const translations = await translateWithGemini(items, geminiKey);
      if (translations) {
        return { translations, provider: "gemini" };
      }
    } catch {
      // Fall through to next provider
    }
  }

  const groqKey = process.env.GROQ_API_KEY;
  if (groqKey) {
    try {
      const translations = await translateWithOpenAiCompatible(
        "https://api.groq.com/openai/v1/chat/completions",
        groqKey,
        "openai/gpt-oss-20b",
        items
      );
      if (translations) {
        return { translations, provider: "groq" };
      }
    } catch {
      // Fall through to next provider
    }
  }

  const openRouterKey = process.env.OPENROUTER_API_KEY;
  if (openRouterKey) {
    try {
      const translations = await translateWithOpenAiCompatible(
        "https://openrouter.ai/api/v1/chat/completions",
        openRouterKey,
        "openrouter/free",
        items,
        {
          "HTTP-Referer":
            process.env.NEXT_PUBLIC_SITE_URL || "https://tuapellido.fun",
          "X-Title": "tuapellido.fun",
        }
      );
      if (translations) {
        return { translations, provider: "openrouter" };
      }
    } catch {
      // Silent fallback
    }
  }

  return { translations: {}, provider: "none" };
}
