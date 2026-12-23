# tuapellido.fun — Expediente Curioso de Apellidos

Especificación técnica y visual definitiva del MVP. Lista para guiar el desarrollo por fases en Cursor.

---

## 1. Concepto y Propuesta de Valor

* **Dominio:** `tuapellido.fun` (alternativa: `miapellido.fun`).
* **Propuesta:** Aplicación web de **fricción cero** (un campo de texto + Enter) que genera un expediente visual y sorprendente sobre cualquier apellido cruzando **9 fuentes de datos globales y gratuitas**.
* **Diferencial:** Enfoque global (sin limitarse a bases locales de un solo país) centrado en el **factor sorpresa, la curiosidad y el contraste bizarro** (un pueblo en Italia, un paper en *Nature*, un asteroide en la NASA y un tema reproducible en la misma pantalla).
* **Estrategia de crecimiento:**
  * **Idioma base:** Español primero (optimizado para grupos de WhatsApp familiares y amigos en Hispanoamérica), con arquitectura preparada para sumar otros idiomas (`/en/ghelfi`) reutilizando el mismo caché.
  * **Motores:** Viralidad orgánica (tarjetas Satori + resumen estilo Wordle para WhatsApp + Stories) y SEO de cola larga por cada apellido buscado (`tuapellido.fun/ghelfi`).

---

## 2. Arquitectura Técnica (Stack $0)

| Capa | Tecnología | Justificación |
|---|---|---|
| **Framework + UI** | **Next.js (App Router) + TypeScript + Tailwind CSS** | Un solo repositorio para frontend, APIs, SEO (`generateMetadata`), streaming y Satori (`next/og`). |
| **Hosting + SSL + Analytics** | **Vercel (Hobby — $0)** | Deploy automático desde GitHub, SSL gratis apuntando DNS desde Hostinger y Vercel Web Analytics gratis. |
| **Base de datos (Caché)** | **Neon (PostgreSQL) + Drizzle ORM** | No pausa el proyecto por inactividad (hiberna y despierta en ~300 ms); 500 MB en `JSONB` guardan +40.000 apellidos. |
| **Mapa interactivo** | **Leaflet + CARTO Dark Matter + Esri** | 100% gratis, sin API key y liviano. |
| **Tarjetas virales** | **`next/og` (`ImageResponse` / Satori)** | Nativo en Next.js, genera PNG `1200×630` (OG) y `1080×1920` (Story) sin headless browser ni errores de CORS. |

### Caché en Dos Capas (ISR + Neon) + Versionado de Reglas
1. **Capa 1 — ISR en el Edge CDN de Vercel (`revalidate = 86400`, 24 horas):** Escudo anti-viralidad. Sirve HTML estático desde el CDN en ~20 ms con cero consultas a Neon. `generateStaticParams` solo pre-construye 5–10 apellidos de ejemplo; el resto se genera bajo demanda.
   * Las tarjetas de Satori (`/api/card/[slug]`) usan `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800`.
2. **Capa 2 — PostgreSQL en Neon (TTL de 30 días):** Memoria persistente que sobrevive a los deploys.
3. **Invalidación inteligente con `rules_version`:** Un registro en Neon es válido solo si `expires_at > NOW()` **y** `rules_version === RULES_VERSION`. Si en el futuro se mejora una regla de limpieza o matching, basta con incrementar `RULES_VERSION` en `src/lib/rules/config.ts` para regenerar expedientes viejos de forma transparente al ser visitados.

### Esquema de Base de Datos (`dossiers`)
```sql
CREATE TABLE dossiers (
  slug          TEXT PRIMARY KEY,              -- 'ghelfi' o 'de-la-cruz'
  display_name  TEXT NOT NULL,                 -- 'Ghelfi' o 'De la Cruz'
  rules_version INTEGER NOT NULL DEFAULT 1,    -- Controla invalidación al mejorar heurísticas
  payload       JSONB NOT NULL,                -- DossierPayload completo y traducido
  highlights    JSONB NOT NULL,                -- DossierHighlights para Satori y metadata
  total_hits    INTEGER NOT NULL DEFAULT 0,    -- Controla indexación SEO
  views         INTEGER NOT NULL DEFAULT 1,    -- Contador base
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  expires_at    TIMESTAMPTZ NOT NULL           -- +30 días (24h si total_hits = 0)
);

CREATE INDEX idx_dossiers_sitemap
  ON dossiers (total_hits, views DESC)
  WHERE total_hits > 0;
```

### Variables de Entorno (`.env.example`)
```bash
# Base de datos (Neon PostgreSQL)
DATABASE_URL="postgresql://user:pass@ep-xxxx.us-east-2.aws.neon.tech/neondb?sslmode=require"

# Cascada de traducción gratuita (en orden de prioridad; si falta una, salta al siguiente nivel)
GEMINI_API_KEY=""
GROQ_API_KEY=""
OPENROUTER_API_KEY=""

# Moderación anti-trolls (OpenAI omni-moderation-latest - 100% gratis)
OPENAI_API_KEY=""

# Complementos de Arte (opcionales; sin key se omiten sin error, D-035)
EUROPEANA_API_KEY=""
SMITHSONIAN_API_KEY=""

# Identidad y buenas prácticas de APIs
NEXT_PUBLIC_SITE_URL="https://tuapellido.fun"
CROSSREF_MAILTO="contacto@tuapellido.fun"
```

### Estructura de Carpetas (Arquitectura Modular)
```text
docs/
└── reference/                      # Prototipos validados para portar sin perder detalles
    ├── diseño.jpeg                 # Mockup visual de referencia
    ├── test-apellido.mjs           # Lógica probada de las 9 APIs
    └── asteroid-orbit-demo.html    # Prototipo aprobado del SVG orbital NASA
src/
├── app/                            # Solo routing de Next.js (ensambla los main/ de cada módulo)
│   ├── layout.tsx                  # Layout raíz, fuentes y tema oscuro
│   ├── page.tsx                    # Home minimalista (buscador + 4 chips de ejemplo)
│   ├── [slug]/
│   │   ├── page.tsx                # Expediente completo (ISR 24h + generateMetadata)
│   │   └── loading.tsx             # Pantalla animada de carga en frío (~3s)
│   ├── api/
│   │   ├── card/[slug]/route.tsx   # Satori: ?format=og (1200x630) y ?format=story (1080x1920)
│   │   └── preview/[id]/route.ts   # Proxy liviano que pide el MP3 fresco a Deezer al tocar Play
│   ├── apellidos/page.tsx          # Índice público de expedientes indexables (footer global)
│   ├── opengraph-image.tsx         # Imagen OG 1200x630 de la home (next/og)
│   ├── sitemap.ts                  # Sitemap dinámico desde Neon: solo expedientes elegibles (isSitemapEligibleDossier, D-043) + home y /apellidos
│   └── robots.ts                   # Reglas estándar apuntando a sitemap.xml
├── components/                     # UI general reutilizable (botones, inputs, contenedores Bento, íconos)
├── hooks/                          # Hooks compartidos del frontend
├── styles/                         # Estilos globales (reset, variables/tokens, tipografía)
├── types/
│   └── dossier.ts                  # Contrato global (ParsedSurname, DossierPayload, DossierHighlights)
├── lib/                            # Infraestructura transversal (sin UI)
│   ├── rules/                      # Capa pura de reglas y heurísticas (sin llamadas HTTP)
│   │   ├── config.ts               # RULES_VERSION, Q-IDs, diccionarios OSM/GBIF, revistas top
│   │   ├── surname.ts              # Validación, normalización y generación de ParsedSurname
│   │   └── filters.ts              # Matching exacto, diversidad de autores, fusión Haversine (<1km)
│   ├── db/                         # Conexión a Neon + schema de Drizzle
│   ├── ai/                         # Moderación + cascada de traducción (Gemini -> Groq -> OpenRouter)
│   └── dossier.ts                  # Orquestador getOrCreateDossier(slug) envuelto en React.cache()
└── modules/                        # Módulos por dominio funcional
    ├── search/                     # Buscador + chips + barra superior
    ├── places/                     # Lugares en el mundo (OSM + Wikidata + WorldMap Leaflet)
    ├── asteroid/                   # Espacio y asteroides (NASA SBDB + AsteroidOrbitSvg)
    ├── people/                     # Personas y famosos (Wikidata)
    ├── music/                      # Música (Deezer + DeezerPlayer)
    ├── science/                    # Ciencia y papers (Crossref)
    ├── species/                    # Biología y especies (GBIF)
    ├── art/                        # Museo y arte (Art Institute of Chicago)
    ├── books/                      # Libros (Open Library)
    ├── tv/                         # TV y series (TVMaze)
    └── share/                      # Viralidad (ShareBar, WhatsApp Wordle, Stories)
```

Estructura interna estándar de cada módulo (`src/modules/<modulo>/`):
```text
src/modules/<modulo>/
├── main/                           # Componente maestro que une lógica (application/) con UI (components/)
├── components/                     # Subcomponentes propios del módulo
├── application/                    # Lógica de frontend (hooks, estado, handlers del módulo)
├── services/                       # Llamadas HTTP a la API externa del módulo (reciben ParsedSurname)
└── types/                          # Interfaces propias del módulo (re-exportadas en src/types/dossier.ts)
```

---

## 3. Contrato de Datos (TypeScript — `src/types/dossier.ts`)

Todos los servicios, la base de datos, los componentes de UI y las tarjetas de Satori deben respetar estrictamente estas interfaces:

```typescript
export interface ParsedSurname {
  raw: string;              // "De la Cruz"
  slug: string;             // "de-la-cruz"
  displayName: string;      // "De la Cruz" (Title Case respetando partículas)
  queryPlain: string;       // "de la cruz" (Photon, Wikidata, TVMaze, Deezer)
  queryExactPhrase: string; // '"de la cruz"' (buscadores full-text cuando es compuesto)
  queryCompact: string;     // "delacruz" (asteroides NASA y variantes latinas en GBIF)
  isCompound: boolean;      // true si tiene 2+ palabras
  tokens: string[];         // ["de", "la", "cruz"]
  coreTokens: string[];     // ["cruz"] (sin partículas: de, del, la, las, los, di, da, van, von, y)
  exactRegex: RegExp;       // /\bde la cruz\b/i sobre texto normalizado NFD sin tildes
}

export interface Coords {
  lat: number;
  lon: number;
}

export interface WikidataEntity {
  id: string;
  name: string;
  description: string;
  type: "person" | "place" | "entity";
  sitelinks: number;
  imageUrl: string | null;
  coords: Coords | null;
  url: string;
}

export interface WorldPlace {
  id: string;
  name: string;
  category: string;         // Ej: "🏘️ Pueblo / Localidad (Aldea / Paraje)"
  location: string;         // Ej: "Mulazzo, Italia"
  country: string;
  coords: Coords;
  streetViewUrl: string;
  source: "osm" | "wikidata";
}

export interface NasaAsteroid {
  name: string;             // Ej: "11510 Borges (1990 VV8)"
  pdes: string;
  semiMajorAxisAu: number;  // a (UA)
  eccentricity: number;     // e
  periodYears: number;      // per / 365.25
  diameterKm: number | null;
  jplUrl: string;
}

export interface GbifSpecies {
  key: number;
  scientificName: string;
  kingdomLabel: string;     // Ej: "🐾 Animal"
  taxonomy: string;         // Ej: "Insecta › Coleoptera › Carabidae"
  url: string;
}

export interface ArtWork {
  id: number;
  title: string;
  artist: string;
  date: string;
  type: string;
  imageUrl: string | null;
  url: string;
}

export interface SciencePaper {
  doi: string;
  title: string;
  author: string;
  year: string | number;
  journal: string;
  citations: number;
  url: string;
}

export interface TvShow {
  name: string;
  year: string;
  language: string;
  posterUrl: string | null;
  url: string;
}

export interface TvPerson {
  name: string;
  country: string;
  imageUrl: string | null;
  url: string;
}

export interface BookItem {
  key: string;
  title: string;
  author: string;
  year: string | number;
  editions: number;
  coverUrl: string | null;
}

export interface MusicTrack {
  trackId: number;
  title: string;
  artist: string;
  album: string;
  coverUrl: string | null;
  hasPreview: boolean;
}

export type ModuleKey =
  | "places"
  | "asteroid"
  | "people"
  | "music"
  | "science"
  | "species"
  | "art"
  | "books"
  | "tv";

export interface DossierPayload {
  people: WikidataEntity[];
  places: WorldPlace[];
  nasa: {
    total: number;
    featured: NasaAsteroid | null;
    others: Array<{ name: string; pdes: string }>;
  };
  species: GbifSpecies[];
  art: ArtWork[];
  science: {
    totalCitations: number;
    topJournals: string[];
    papers: SciencePaper[];
  };
  tv: {
    shows: TvShow[];
    people: TvPerson[];
  };
  books: BookItem[];
  music: MusicTrack[];
  meta: {
    generatedAt: string;
    rulesVersion: number;
    translationProvider: "gemini" | "groq" | "openrouter" | "none";
  };
}

export interface DossierHighlights {
  totalHits: number;
  placesCount: number;
  countries: string[];
  peopleCount: number;
  topPerson: string | null;
  hasAsteroid: boolean;
  asteroidName: string | null;
  speciesCount: number;
  topSpecies: string | null;
  artworksCount: number;
  papersCount: number;
  totalCitations: number;
  topJournal: string | null;
  tvCount: number;
  booksCount: number;
  tracksCount: number;
  pendingMissions: ModuleKey[];
  headlineFact: string | null; // Dato gancho #1 calculado de forma determinística
}
```

* **Regla determinística para `headlineFact`:** Seleccionar el primer dato disponible en este orden de impacto: Asteroide NASA → Especie biológica → Paper en revista top / +500 citas → Obra de museo → Lugares en X países → Libros / Música.

---

## 4. Capa de Reglas y Heurísticas (`src/lib/rules/`)

Toda lógica de normalización, matching, filtros anti-ruido y excepciones vive **aislada en funciones puras** (sin `fetch`), para poder ajustarla y testearla sin tocar los servicios de red ni la UI.

### Reglas y constantes validadas (`config.ts` y `filters.ts`)
* **`RULES_VERSION = 1`** (incrementar al modificar heurísticas).
* **User-Agent unificado:** `TuApellidoFun/1.0 (+https://tuapellido.fun)` en Wikimedia, Art Institute of Chicago y Crossref.
* **Matching exacto:** Normalizar NFD sin tildes y aplicar `parsed.exactRegex` (`\b<termino>\b`) en las 9 APIs.
* **Apellidos compuestos (`isCompound === true`):**
  * **GBIF:** usar `queryCompact` para sufijos latinos (`-i`, `-ii`, `-ae`, `-ensis`) en lugar de agregar sufijos a una frase con espacios.
  * **NASA SBDB:** buscar tanto por `queryPlain` como por `queryCompact` (los asteroides suelen omitir espacios, ej. `Delacruz`, `Sanmartin`).
  * **Crossref / Wikidata / Open Library:** usar `queryExactPhrase` y exigir coincidencia exacta en `author.family` / `label`.
* **Wikidata:** ignorar `Q101352` (apellido), `Q4167410` (desambiguación) y objetos astronómicos (`Q3863`, `Q386724`, `Q6999`). Ordenar por `sitelinks`. Fusionar lugares con `P625` con Photon usando distancia Haversine **< 1 km** para evitar pines duplicados.
* **Photon / OSM:** descartar `osm_value` genéricos (`yes`, `unclassified`, `road`, `unknown`) y traducir rubros con diccionario estático al español.
* **NASA SBDB:** manejar HTTP `200`, `404` y `300` (múltiples coincidencias: elegir mejor match y hacer segundo fetch por `pdes` con `phys-par=1`).
* **GBIF:** filtrar por `datasetKey=d7dddbf4-2cf0-4f39-9b2a-bb099caae36c` (*Backbone Taxonomy*), `rank=SPECIES`, `status=ACCEPTED`.
* **Art Institute of Chicago:** `is_public_domain=true`, coincidencia exacta en título o artista, header `AIC-User-Agent`.
* **Crossref:** ordenar por `is-referenced-by-count` desc, enviar `mailto`, destacar revistas top (*Nature*, *Science*, *PNAS*, *The Lancet*, *Cell*, *NEJM*).
* **Open Library y Deezer:** regla de diversidad de **máximo 2 ítems por autor/artista** en la primera pasada. Nunca cachear la URL temporal del MP3 de Deezer (solo `trackId`, refrescando vía `/api/preview/[id]` al tocar Play).

### Conectores complementarios y sumatoria acotada (D-034 a D-038)
* **Arte:** AIC (IIIF) es la fuente primaria. Si devuelve menos de **3 obras** (`ART_FALLBACK_THRESHOLD`), se consultan **Europeana** y **Smithsonian Open Access** en la misma request, con timeout de 4 s y solo imágenes CC0 o dominio público. Resultado deduplicado y limitado a **6 ítems**.
* **Libros:** **Open Library** e **Internet Archive** en paralelo (`Promise.allSettled`), con timeout de 4 s para Internet Archive. Deduplicado y limitado a **6 ítems**.
* **Música:** **iTunes Search API** complementa a **Deezer** solo si Deezer aporta menos de **3 pistas**. Las pistas de iTunes muestran enlace a tienda y no tienen vista previa. No se persiste ninguna URL de audio.
* **Especies (GBIF):** nombre común en español (`vernacularNames`, `language=spa`). Si solo hay nombre en inglés, se traduce con la cascada. El origen del match se rotula con la variante latina que matcheó (`matchedVariant`).
* **Ciencia (Crossref):** título traducido al español con el original en `titleOriginal`.
* **Origen y modo:** cada ítem lleva `origin`. Cada slot calcula `mode` (`primary` | `fallback` | `merged`) y `sources`. `fallback` solo aparece cuando la fuente primaria no aporta nada; `merged` mantiene el estado `exact`.
* **Umbral de APIs caídas:** solo cuentan las 9 fuentes primarias. Los complementos fallidos no bloquean la persistencia.

---

## 5. Traducción, Moderación y Estados Borde (Edge Cases)

### Cascada gratuita de traducción (descripciones de Wikidata, títulos de papers y nombres comunes de GBIF en inglés)
1. **Gemini (`gemini-2.5-flash`)** con `thinkingBudget: 0` (tier gratuito sin tarjeta).
2. **Groq** (fallback rápido, tier gratuito sin tarjeta).
3. **OpenRouter (`openrouter/free`)** (emergencia).
4. **Fallback silencioso:** dejar el texto original en inglés si todo falla.

### Estados Borde
| Caso | Regla exacta | Comportamiento en DB / SEO / UI |
|---|---|---|
| **Validación de input** | Solo letras Unicode (incluye tildes, `ñ`, `ü`), espacios, guiones `-` y apóstrofes `'`. Largo **2 a 30 caracteres**, máximo 3 palabras. | Validación inline en el buscador. Si entran directo a URL inválida (`/12345`), devolver `notFound()` (no contamina ISR ni DB). |
| **Apellidos compuestos y tildes** | `Pérez` → `perez` · `De la Cruz` → `de-la-cruz` · `O'Connor` → `o-connor`. | `displayName` en *Title Case* respetando partículas en minúscula (`de`, `del`, `la`, `las`, `los`, `di`, `da`, `van`, `von`, `y`). |
| **Expediente vacío (`totalHits === 0`)** | Las 9 APIs devolvieron 0 resultados. | Cachear en Neon solo **24 horas**. En `generateMetadata`: `robots: { index: false, follow: true }` y excluir de `sitemap.ts`. UI simpática (*"Territorio virgen..."*) + misiones pendientes + buscador. |
| **No indexable (D-043)** | Slug en la blocklist técnica o sin forma de apellido, o menos de 2 módulos con datos. | Se renderiza y cachea normalmente, con `robots: { index: false, follow: true }` y canonical propio. Excluido de `sitemap.ts`, `/apellidos` y enlaces internos. |
| **Bloqueado por Moderación** | Filtro local rápido + `omni-moderation-latest` (timeout 2,5 s; *fail-open* si OpenAI cae). | **No** llama a las 9 APIs, **no** se guarda en Neon, `robots: { index: false }`, pantalla neutral. |
| **APIs caídas o lentas** | `Promise.allSettled` con timeout individual de **6 segundos**. | Renderiza lo que respondió. Si fallan **4 o más APIs** a la vez, se muestra pero **no** se guarda en caché de 30 días. |

---

## 6. Diseño Visual, Viralidad y Reglas Mobile-First

> **Referencia visual:** los tokens, tipografía y componentes detallados viven en [`docs/design-system.md`](./design-system.md), y el mockup en `docs/reference/diseño.jpeg`. Las diferencias entre esta sección y el mockup están registradas como `Pendiente` en [`docs/decisions.md`](./decisions.md) (D-012).

### Estética Editorial Bento (Solo Modo Oscuro)
* **Tema oscuro único:** El producto opera exclusivamente en modo oscuro, sin modo claro, sin toggles de tema ni variantes basadas en `prefers-color-scheme`.
* **Paleta de alto contraste:**
  * Canvas: `#0B0C0F` · Tarjetas: `#15171C` · Bordes sutiles: `#27272A`.
  * Tarjetas estrella: **Espacio / NASA** en `#070B18` y **Reproductor de Música** en `#0B1914` con gradiente esmeralda/teal sutil (ver D-028).
  * Textos: wordmark en `#FFFFFF` con `.fun` en `#818CF8` / `#A5B4FC`, títulos en `#FFFFFF`, descripciones y metadatos secundarios en `#E2E8F0` / `#CBD5E1` (evitar grises apagados).
* **Tipografía (`next/font`):** Sans-serif geométrica moderna en toda la app (`Plus Jakarta Sans`, sin serifa en el layout principal) y `JetBrains Mono` para datos técnicos (parámetros orbitales, coordenadas, citas).
* **Navbar:** Limpio y minimalista, sin logo fijo por ahora (solo wordmark `tuapellido.fun` + buscador).
* **Tarjetas Satori (`og` y `story`):** Mantener la misma identidad oscura y alto contraste legible en PNG `1200×630` y `1080×1920`.
* **Mapa Leaflet:** Usa **CARTO Dark Matter** (`dark_all`) por defecto, incluye switch **Satélite (Esri World Imagery)** y links gratis a **Google Street View**. Atribución visible: `© OpenStreetMap © CARTO`. *(Nota de escala comercial: migrar tiles a OpenFreeMap si se monetiza).*

### Orden y Densidad Editorial de Módulos en `/[slug]` (solo los que tienen datos)
* **Cabecera del expediente:** Apellido destacado + **barra de métricas unificada** con los conteos clave del dossier.
1. **Lugares en el mundo** *(2 col)* — Mapa CARTO Dark Matter + lista lateral de lugares con rubro y enlace a Street View.
2. **Espacio y Asteroides** *(2 col, `#070B18`)* — `AsteroidOrbitSvg` animado + chips orbitales (semieje, excentricidad, período, diámetro) + comparación de tamaño.
3. **Personas y Famosos** *(1–2 col)* — Grilla de personas destacadas con foto Wikimedia (o monograma), rol/descripción traducida y enlace externo.
4. **Música** *(1 col, `#0B1914` + gradiente esmeralda/teal, D-028)* — Reproductor con lista de hasta 5 temas, Play/Pause (`/api/preview/[id]`) y barra de progreso de 30s. Las pistas de iTunes (complemento, D-037) muestran enlace a tienda en lugar de reproductor.
5. **Ciencia y Papers** *(1 col)* — Encabezado de impacto (citas totales + revistas top) + lista de papers con conteo de citas y DOI.
6. **Biología y Especies** *(1 col, tinte botánico)* — Nombre científico en cursiva y taxonomía.
7. **Museo y Arte** *(1–2 col)* — Galería de arte con marco neutro en HD y modal de ampliación. Cada obra muestra su origen (AIC, o Europeana y Smithsonian como complemento, D-035).
8. **Libros** *(1 col)* — Estante de libros con tapas reales (o tapa tipográfica de respaldo) y cantidad de ediciones.
9. **TV y Series** *(1 col)* — Pósters de series y fotos de actores/equipo.
* **Cierre:** Caja punteada de **Misiones pendientes** (módulos en 0) → **Bloque viral** con vista previa de la tarjeta `9:16` y 3 botones (WhatsApp estilo Wordle, Stories con Web Share API / descarga PNG, Copiar link) → **Buscador repetido al pie**.

### Reglas Mobile-First (85% tráfico WhatsApp)
* Mapa Leaflet con altura acotada (`280–320px`) y protección anti-trampa de scroll (activar interacción por toque o dos dedos).
* Carruseles horizontales `snap-x` en móvil para Personas, Arte, Libros y TV.
* Un solo reproductor de audio sonando a la vez.
* Botón sticky *"Buscar mi apellido"* visible en la barra superior al scrollear.

---

## 7. Roadmap de Implementación en 5 Fases (para Cursor)

> **Regla de trabajo en Cursor:** ejecutar **una fase por chat**, validando cada paso antes de avanzar. Copiar `test-apellido.mjs` y `asteroid-orbit-demo.html` en `docs/reference/` antes de la Fase 2.

1. **Fase 1 — Base, Tipos, Reglas y DB:**
   * Inicializar Next.js (App Router + TypeScript + Tailwind CSS) + Drizzle ORM + Neon.
   * Crear `.env.example`, `src/types/dossier.ts`, `src/lib/db/schema.ts` (tabla `dossiers` con `rules_version`) y la capa pura `src/lib/rules/` (`config.ts`, `surname.ts`, `filters.ts`).
   * Probar `parseSurname()` con `Ghelfi`, `Borges`, `De la Cruz`, `O'Connor`, `Pérez`.
2. **Fase 2 — Motor de Datos (9 APIs) + IA + Orquestador:**
   * Portar las 9 funciones de `docs/reference/test-apellido.mjs` a `src/modules/<modulo>/services/` consumiendo `ParsedSurname` y `src/lib/rules/`.
   * Implementar moderación (`omni-moderation-latest`) y cascada de traducción (`Gemini 2.5 Flash` con `thinkingBudget: 0` → `Groq` → `OpenRouter`).
   * Implementar cálculo de `DossierHighlights` y `getOrCreateDossier(slug)` en `src/lib/dossier.ts` envuelto en `React.cache()`.
   * Escribir tests unitarios de servicios (mockeando `fetch`), moderación, traducción y orquestador (`*.test.ts`).
3. **Fase 3 — UI Editorial Bento + Componentes Interactivos:**
   * Configurar `next/font` (sans-serif geométrica + mono), `src/styles/` y el tema oscuro único de alto contraste.
   * Armar Home (`/`), `loading.tsx` animado y `/[slug]/page.tsx` (ensamblando `main/` de cada módulo) con `export const revalidate = 86400`.
   * Construir los módulos interactivos: `places` (`WorldMap.tsx` con `dynamic ssr: false`, CARTO Dark Matter + Esri), `asteroid` (`AsteroidOrbitSvg.tsx` desde `docs/reference/asteroid-orbit-demo.html`) y `music` (`DeezerPlayer.tsx` + `/api/preview/[id]`).
   * Escribir tests funcionales de componentes (`*.test.tsx` con React Testing Library) verificando interacciones, estados y renderizado condicional (sin testear estilos ni copy exacto).
4. **Fase 4 — Viralidad (Satori) y SEO:**
   * Implementar `/api/card/[slug]/route.tsx` con `next/og` (`?format=og` y `?format=story`, contraste oscuro legible, zona segura de 250px arriba/abajo, `Cache-Control: s-maxage=86400`).
   * Armar `ShareBar.tsx` (WhatsApp Wordle + Web Share API con fallback descarga PNG + copiar link).
   * Configurar `generateMetadata` (`noindex` en vacíos/bloqueados), `sitemap.ts` y `robots.ts`.
5. **Fase 5 — QA Mobile y Deploy:**
   * Probar en celular real (scroll del mapa, Web Share API, contraste oscuro, preview en WhatsApp).
   * Deploy en Vercel Hobby, configurar DNS de `tuapellido.fun` en Hostinger y activar Vercel Web Analytics.