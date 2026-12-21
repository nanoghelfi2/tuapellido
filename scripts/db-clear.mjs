import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { neon } from "@neondatabase/serverless";

const ENIE_PLACEHOLDER = "\uE000";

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

function toSurnameSlug(input) {
  const cleaned = input.normalize("NFC").trim().replace(/\s+/g, " ");
  return cleaned
    .normalize("NFC")
    .toLocaleLowerCase("es")
    .replace(/ñ/g, ENIE_PLACEHOLDER)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replaceAll(ENIE_PLACEHOLDER, "ñ")
    .replace(/['\s]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

async function main() {
  const args = process.argv.slice(2).filter((arg) => arg !== "--");

  if (args.length === 0) {
    console.error("Uso: npm run db:clear -- <apellido> [apellido2 ...]");
    console.error('Ejemplo: npm run db:clear -- garcia "De la Cruz" muñoz');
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

  for (const rawInput of args) {
    const slug = toSurnameSlug(rawInput);
    if (!slug) {
      console.warn(`- Omitido "${rawInput}": no genera un slug válido.`);
      continue;
    }

    const deleted = await sql`
      DELETE FROM dossiers
      WHERE slug = ${slug}
      RETURNING slug, display_name
    `;

    if (deleted.length > 0) {
      const row = deleted[0];
      console.log(
        `✓ Eliminado de dossiers: "${row.display_name}" (slug: ${row.slug})`
      );
    } else {
      console.log(`• No existía en dossiers: slug "${slug}"`);
    }
  }
}

main().catch((err) => {
  console.error("Error al limpiar la base de datos:", err);
  process.exit(1);
});
