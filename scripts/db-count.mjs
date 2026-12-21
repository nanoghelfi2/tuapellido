import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { neon } from "@neondatabase/serverless";

const DEFAULT_DATE = "21/12/2026";

function loadEnvFiles() {
  if (process.env.DATABASE_URL) return;

  for (const file of [".env.local", ".env"]) {
    const fullPath = resolve(process.cwd(), file);
    if (existsSync(fullPath) && typeof process.loadEnvFile === "function") {
      process.loadEnvFile(fullPath);
      if (process.env.DATABASE_URL) return;
    }
  }
}

/**
 * Parsea fechas en formato DD/MM/YYYY o YYYY-MM-DD al inicio del día en hora local.
 */
function parseSinceDate(raw) {
  const input = raw.trim();

  let year;
  let month;
  let day;

  const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(input);
  const ymd = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(input);

  if (dmy) {
    day = Number(dmy[1]);
    month = Number(dmy[2]);
    year = Number(dmy[3]);
  } else if (ymd) {
    year = Number(ymd[1]);
    month = Number(ymd[2]);
    day = Number(ymd[3]);
  } else {
    return null;
  }

  const date = new Date(year, month - 1, day, 0, 0, 0, 0);
  if (
    Number.isNaN(date.getTime()) ||
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return null;
  }

  return date;
}

function formatDateTime(value) {
  const d = new Date(value);
  return d.toLocaleString("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

async function main() {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");
  const rawDate = args[0] ?? DEFAULT_DATE;
  const since = parseSinceDate(rawDate);

  if (!since) {
    console.error(`Fecha inválida: "${rawDate}".`);
    console.error("Uso: npm run db:count -- [DD/MM/YYYY | YYYY-MM-DD]");
    console.error("Ejemplo: npm run db:count -- 21/12/2026");
    process.exit(1);
  }

  loadEnvFiles();

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    console.error(
      "Error: DATABASE_URL no está configurada (revisá .env.local o las variables de entorno)."
    );
    process.exit(1);
  }

  const sql = neon(databaseUrl);

  const rows = await sql`
    SELECT slug, display_name, total_hits, created_at
    FROM dossiers
    WHERE created_at >= ${since.toISOString()}
    ORDER BY created_at ASC
  `;

  console.log(
    `\nNuevos apellidos generados a partir del ${rawDate}: ${rows.length}\n`
  );

  for (const row of rows) {
    console.log(
      `  • ${row.display_name} (${row.slug}) — ${row.total_hits} hallazgos — ${formatDateTime(row.created_at)}`
    );
  }

  if (rows.length > 0) {
    console.log("");
  }
}

main().catch((err) => {
  console.error("Error al consultar la base de datos:", err);
  process.exit(1);
});
