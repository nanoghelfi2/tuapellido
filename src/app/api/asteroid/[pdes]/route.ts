import { NextResponse } from "next/server";
import { fetchAsteroidByPdes } from "@/modules/asteroid/services/nasa";

const CACHE_HEADERS = {
  "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ pdes: string }> }
) {
  const { pdes } = await context.params;
  const decoded = decodeURIComponent(pdes).trim();

  if (!decoded || decoded.length > 40) {
    return NextResponse.json(
      { error: "Designación de asteroide inválida" },
      { status: 400 }
    );
  }

  try {
    const asteroid = await fetchAsteroidByPdes(decoded);
    if (!asteroid) {
      return NextResponse.json(
        { error: "Asteroide no encontrado" },
        { status: 404 }
      );
    }

    return NextResponse.json(asteroid, {
      status: 200,
      headers: CACHE_HEADERS,
    });
  } catch {
    return NextResponse.json(
      { error: "Error consultando NASA JPL SBDB" },
      { status: 502 }
    );
  }
}
