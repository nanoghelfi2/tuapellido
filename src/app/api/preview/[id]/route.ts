import { NextResponse } from "next/server";

const DEEZER_TRACK_API = "https://api.deezer.com/track";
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
    const res = await fetch(`${DEEZER_TRACK_API}/${id}`, {
      signal: AbortSignal.timeout(TIMEOUT_MS),
      cache: "no-store",
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: "No se pudo consultar Deezer" },
        { status: 502, headers: { "Cache-Control": "no-store" } }
      );
    }

    const data = (await res.json()) as {
      preview?: string;
      error?: { message?: string };
    };

    if (!data.preview) {
      return NextResponse.json(
        { error: "La pista no tiene vista previa disponible" },
        { status: 404, headers: { "Cache-Control": "no-store" } }
      );
    }

    return NextResponse.json(
      { previewUrl: data.preview },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { error: "Tiempo de espera agotado al consultar Deezer" },
      { status: 504, headers: { "Cache-Control": "no-store" } }
    );
  }
}
