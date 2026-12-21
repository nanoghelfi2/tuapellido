import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { moderateSurname } from "./moderation";
import { translateFieldsBatch } from "./translate";

const originalEnv = { ...process.env };

beforeEach(() => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.GEMINI_API_KEY;
  delete process.env.GROQ_API_KEY;
  delete process.env.OPENROUTER_API_KEY;
});

afterEach(() => {
  process.env = { ...originalEnv };
  vi.unstubAllGlobals();
});

describe("moderateSurname", () => {
  it("bloquea términos de la lista local sin llamar a OpenAI", async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const res = await moderateSurname("Hitler");
    expect(res).toEqual({ allowed: false, reason: "local_blocklist" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("opera fail-open si falta OPENAI_API_KEY o si OpenAI falla", async () => {
    const resNoKey = await moderateSurname("Ghelfi");
    expect(resNoKey).toEqual({ allowed: true, reason: "fail_open" });

    process.env.OPENAI_API_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("timeout")));

    const resTimeout = await moderateSurname("Ghelfi");
    expect(resTimeout).toEqual({ allowed: true, reason: "fail_open" });
  });

  it("bloquea si OpenAI devuelve flagged: true", async () => {
    process.env.OPENAI_API_KEY = "test-key";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ results: [{ flagged: true }] }), {
          status: 200,
        })
      )
    );

    const res = await moderateSurname("AlgoOfensivo");
    expect(res).toEqual({ allowed: false, reason: "openai_flagged" });
  });
});

describe("translateFieldsBatch", () => {
  it("salta proveedores sin API key y usa el siguiente en cascada (Groq)", async () => {
    process.env.GROQ_API_KEY = "groq-test-key";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({ "wd:Q909": "escritor argentino" }),
              },
            },
          ],
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await translateFieldsBatch({ "wd:Q909": "Argentine writer" });
    expect(res).toEqual({
      translations: { "wd:Q909": "escritor argentino" },
      provider: "groq",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(String(fetchMock.mock.calls[0][0])).toContain("api.groq.com");
  });

  it("envía en un solo batch las claves namespaced de papers y especies", async () => {
    process.env.GROQ_API_KEY = "groq-test-key";
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(
        JSON.stringify({
          choices: [
            {
              message: {
                content: JSON.stringify({
                  "cr:10.1000/x": "Efectos del tratamiento",
                  "gbif:99": "Escarabajo",
                }),
              },
            },
          ],
        }),
        { status: 200 }
      )
    );
    vi.stubGlobal("fetch", fetchMock);

    const res = await translateFieldsBatch({
      "cr:10.1000/x": "Treatment effects",
      "gbif:99": "Beetle",
    });

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const body = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(body.messages[1].content).toContain("cr:10.1000/x");
    expect(body.messages[1].content).toContain("gbif:99");
    expect(res.translations["gbif:99"]).toBe("Escarabajo");
  });

  it("hace fallback silencioso a none si todos los proveedores fallan o faltan keys", async () => {
    const res = await translateFieldsBatch({ "wd:Q909": "Argentine writer" });
    expect(res).toEqual({ translations: {}, provider: "none" });
  });
});
