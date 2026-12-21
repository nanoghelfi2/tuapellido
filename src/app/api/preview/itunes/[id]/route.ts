import { NextResponse } from "next/server";

const ITUNES_LOOKUP_API = "https://itunes.apple.com/lookup";
const TIMEOUT_MS = 6000;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;

  if (!/^\d+$/.test(id)) {
    return NextResponse.json(
      { error: "ID de pista inválido" },
      { status: 400, headers: { "Cache-Control": "no-store" } }
    );
  }

  try {
    const res = await fetch(`${ITUNES_LOOKUP_API}?id=${id}&entity=song`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "No se pudo consultar iTunes" },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const data = (await res.json()) as {
      results?: Array<{ previewUrl?: string }>;
    };

    const previewUrl = data.results?.find((item) => item.previewUrl)?.previewUrl;

    if (!previewUrl) {
      return NextResponse.json(
        { error: "La pista no tiene vista previa disponible" },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      { previewUrl },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Tiempo de espera agotado al consultar iTunes" },
      { status: 504, headers: { "Cache-Control": "no-store" } }
    );
  }
}
