# Registro de Decisiones — tuapellido.fun

Registro cronológico de decisiones importantes del proyecto (formato corto tipo ADR).

**Regla:** toda decisión importante (stack, arquitectura, diseño, reglas, configuración, dependencias, cambios de alcance) se registra acá con fecha, contexto, decisión, motivo y consecuencias. Las decisiones que cambian se marcan como `Reemplazada por D-XXX`, nunca se borran.

**Estados:** `Vigente` · `Pendiente` (requiere decisión del usuario) · `Reemplazada`.

---

## D-001 · Stack $0 con Next.js, Neon y Vercel Hobby
- **Fecha:** 2026-12-19 (heredada de la spec)
- **Estado:** Vigente
- **Decisión:** Next.js App Router + TypeScript + Tailwind CSS, Drizzle ORM sobre Neon PostgreSQL, hosting en Vercel Hobby.
- **Motivo:** Operar a costo $0 con deploy automático, SSL gratis, Satori nativo (`next/og`) y base que no se pausa por inactividad.
- **Consecuencias:** No usar servicios de pago ni `next/image` para imágenes externas (cuota de Image Optimization).

## D-002 · Solo modo oscuro
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** El producto usa un único tema oscuro. Sin toggle, sin `next-themes`, sin `prefers-color-scheme`.
- **Motivo:** Identidad visual única y de alto contraste; simplifica el CSS y las tarjetas de Satori.
- **Consecuencias:** Paleta fija en `docs/design-system.md`. Leaflet usa CARTO Dark Matter por defecto.

## D-003 · Tipografía sans-serif geométrica (sin serifas)
- **Fecha:** 2026-12-19
- **Estado:** Vigente (confirmada por la spec y las reglas) · con discrepancia abierta, ver D-012.
- **Decisión:** Sans-serif geométrica en todo el layout. `Plus Jakarta Sans` para UI y `JetBrains Mono` para datos técnicos. Se eliminó `Instrument Serif`.
- **Motivo:** Lectura moderna y consistente con el diseño de referencia.
- **Consecuencias:** `next/font` carga `Plus Jakarta Sans` y `JetBrains Mono`.

## D-004 · Navbar limpio, sin logo fijo por ahora
- **Fecha:** 2026-12-19
- **Estado:** Reemplazada por D-023
- **Decisión:** Navbar con wordmark `tuapellido.fun` (`tuapellido` en `#FFFFFF`, `.fun` en `#A5B4FC`) + buscador + botón `Investigar`. Sin logo/isotipo.
- **Motivo:** Pedido explícito del usuario, para mantener la barra limpia.

## D-005 · Densidad Bento y orden de módulos en `/[slug]`
- **Fecha:** 2026-12-19
- **Estado:** Vigente, con diferencias abiertas (ver D-012).
- **Decisión:** Barra de métricas unificada; mapa + lista de lugares con Street View; asteroide NASA con chips orbitales; personas con rol y enlace; galería de arte con marco neutro; estante de libros con ediciones; papers con citas; reproductor de música con lista de temas.
- **Motivo:** Alinear la spec con el diseño de referencia `docs/reference/diseño.jpeg`.

## D-006 · Mapa con CARTO Dark Matter por defecto
- **Fecha:** 2026-12-19
- **Estado:** Reemplazada por D-025
- **Decisión:** Leaflet con CARTO Dark Matter (`dark_all`) por defecto, switch a Esri World Imagery (satélite), atribución `© OpenStreetMap © CARTO`.
- **Motivo:** Coherencia con el modo oscuro único (D-002).
- **Consecuencias:** `WorldMap.tsx` se carga con `dynamic(..., { ssr: false })`.

## D-007 · Caché en dos capas y versionado de reglas
- **Fecha:** 2026-12-19 (heredada de la spec)
- **Estado:** Vigente
- **Decisión:** Capa 1: ISR en el CDN (`revalidate = 86400`). Capa 2: Neon con TTL de 30 días. Un registro es válido si `expires_at > NOW()` y `rules_version === RULES_VERSION`.
- **Motivo:** Escudo anti-viralidad y memoria persistente que sobrevive a los deploys.

## D-008 · Next.js 16 sin Cache Components
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** `cacheComponents` desactivado en `next.config.ts`. Se quitó `partialPrefetching`, porque Next exige `cacheComponents` para usarlo.
- **Motivo:** Cache Components es incompatible con `export const revalidate = 86400` (ISR clásico) que exige el spec. El usuario eligió desactivarlo.
- **Consecuencias:** Se usa ISR clásico en `src/app/[slug]/page.tsx`.

## D-009 · Scaffold de Next.js y nombre del paquete
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** El proyecto se generó con `create-next-app@latest` (Next 16.5.3, TypeScript, Tailwind 4, ESLint, App Router, `src/`, alias `@/*`) en una carpeta temporal y se copió al repo, sin pisar `README.md` ni `.env.local`. El paquete se renombró a `tuapellido-fun`.
- **Motivo:** El directorio ya tenía archivos y `create-next-app` no los sobrescribe limpio.
- **Consecuencias:** El scaffold trajo `AGENTS.md` y `src/app/page.tsx` con el template por defecto (se reemplaza en Fase 1). El `.gitignore` ignora `.env*`.

## D-010 · Dependencias instaladas
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:**
  - Runtime: `drizzle-orm`, `@neondatabase/serverless`, `leaflet`, `lucide-react`.
  - Dev: `drizzle-kit`, `@types/leaflet`.
  - Ya venían del scaffold: `next`, `react`, `react-dom`, `tailwindcss`, `eslint`, `eslint-config-next`, `typescript`.
- **Motivo:** Lo que pide el spec. Satori (`next/og`) y `next/font` vienen incluidos en Next.
- **Prohibidas por reglas:** `next-themes`, `html2canvas`.
- **Pendiente:** framework de tests (ver D-013).

## D-011 · Variables de entorno en `.env.local`
- **Fecha:** 2026-12-19
- **Estado:** Vigente, con variables faltantes (ver D-014)
- **Decisión:** Las claves viven en `.env.local`, que está ignorado por git (`.env*`). Nunca se commitean valores reales.
- **Variables presentes (solo nombres):** `DATABASE_URL`, `GEMINI_API_KEY`, `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `OPENAI_API_KEY`.
- **Cascada de traducción:** si falta una clave de un proveedor, se salta sin error (spec sección 3).

## D-012 · Discrepancias abiertas entre spec y diseño de referencia
- **Fecha:** 2026-12-19
- **Estado:** Vigente (resuelta)
- **Resolución:**
  1. **Biología y TV:** se mantienen y renderizan cuando hay datos (spec).
  2. **Buscador repetido al pie y Misiones pendientes:** implementados (spec).
  3. **Fuente:** `Plus Jakarta Sans` + `JetBrains Mono` (D-003).
  4. **Badge "Expediente global":** se mantiene en el encabezado con estética oscura de alto contraste (`Badge variant="accent"`).
  5. **Enlace de personas:** Wikipedia (`eswiki` → `enwiki` → `itwiki`) como enlace principal visible en la tarjeta, usando Wikidata por debajo para resolver el ID y como fallback si no hay artículo en Wikipedia.

## D-013 · Estrategia de testing con Vitest (Frontend y Backend)
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:**
  - Stack: `vitest`, `@vitejs/plugin-react`, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event` y `jsdom` (más `@types/node@^22`).
  - `vitest.config.ts` separa dos proyectos: `backend` (`*.test.ts`, entorno `node`) y `frontend` (`*.test.tsx`, entorno `jsdom` + `src/test/setup.ts`).
  - Política de testing: en backend se prueban reglas puras, servicios HTTP (mockeando `fetch`), IA y orquestador; en frontend se prueban funcionalidad, interacciones, estados y renderizado condicional. **No** se testean estilos/clases CSS ni textos/labels exactos que se rompan al ajustar copy.
- **Motivo:** Garantizar calidad real en lógica y comportamiento de UI sin tests frágiles acoplados al diseño o al texto.

## D-014 · Variables de entorno faltantes
- **Fecha:** 2026-12-19
- **Estado:** Vigente (resuelta)
- **Resolución:** El usuario configuró `NEXT_PUBLIC_SITE_URL` y `CROSSREF_MAILTO` en `.env.local` y en Vercel.

## D-015 · Warnings de ESLint y vulnerabilidades pendientes
- **Fecha:** 2026-12-19
- **Estado:** Vigente (resuelta)
- **Resolución:** Se bajó `eslint` a `^9` para alinear el peer dependency con `eslint-config-next@16.5.3` sin warnings. Las 4 vulnerabilidades moderadas de `npm audit` provienen de dependencias transitivas de desarrollo (`drizzle-kit` / `esbuild`) y no afectan el runtime de producción.

## D-016 · `drizzle-kit` leyendo `.env.local` con `process.loadEnvFile`
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** En `drizzle.config.ts`, cargar `.env.local` usando `process.loadEnvFile(".env.local")` (nativo de Node 22) si el archivo existe.
- **Motivo:** Evitar sumar `dotenv` como dependencia extra para que `npm run db:push` lea `DATABASE_URL` en local.

## D-017 · Documentación obligatoria
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** Toda decisión importante y todo cambio de funcionamiento se documenta. Este archivo registra decisiones; `docs/setup.md` registra cómo instalar, correr y configurar el proyecto.
- **Motivo:** Pedido explícito del usuario: documentar todo lo importante para retomar el proyecto sin perder contexto.

## D-018 · Arquitectura modular por dominio en `src/modules/`
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** Reemplazar la estructura plana por una arquitectura modular dentro de `src/`:
  - Generales: `src/app/` (solo routing/ISR/API, ensambla `main/` de cada módulo), `src/components/` (UI genérica), `src/hooks/`, `src/styles/` (reset, variables, fuentes), `src/types/` (contrato global `dossier.ts`) y `src/lib/` (infraestructura transversal: `db/`, `ai/`, `rules/`, `dossier.ts`).
  - Módulos en `src/modules/`: `search`, `places`, `asteroid`, `people`, `music`, `science`, `species`, `art`, `books`, `tv` y `share`.
  - Capas internas de cada módulo: `main/` (componente maestro), `components/`, `application/` (lógica de frontend), `services/` (llamadas HTTP a la API externa) y `types/`.
- **Motivo:** Separar responsabilidades por dominio y capa, manteniendo `src/app/` liviano y cada bloque del expediente autocontenido.
- **Consecuencias:** Los servicios HTTP de las 9 APIs viven en `src/modules/<modulo>/services/` y son orquestados por `src/lib/dossier.ts`. Las reglas puras globales siguen aisladas en `src/lib/rules/`.

## D-019 · Sistema de diseño base (`src/styles/`, Tailwind v4 y `lucide-react`)
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:**
  - Tailwind CSS v4 es el manejador principal de estilos, conectado a los tokens de `docs/design-system.md` mediante `@theme inline` en `src/styles/globals.css`.
  - CSS puro en `src/styles/`: `variables.css` (tokens dark-only), `reset.css` (`color-scheme: dark`, focus, scrollbar), `fonts.ts` + `fonts.css` (`Plus Jakarta Sans` + `JetBrains Mono` vía `next/font/google`) y `globals.css` (punto de entrada único importado en `src/app/layout.tsx`, reemplazando `src/app/globals.css`).
  - `*.module.css` reservado únicamente para casos puntuales donde Tailwind no alcance.
  - Íconos generales con `lucide-react` centralizados en `src/components/icons/index.tsx` más un SVG propio liviano para WhatsApp.
  - Componentes generales sin lógica de negocio en `src/components/` (`layout/` + `ui/`) y helper `src/lib/cn.ts`.
- **Motivo:** Separar configuración global de estilos de la UI de módulos y dejar lista la librería base de componentes reutilizables alineada con `docs/reference/diseño.jpeg`.
- **Consecuencias:** Todas las clases semánticas (`bg-canvas`, `bg-surface`, `text-text-primary`, `border-border-subtle`, etc.) están disponibles directo en Tailwind sin duplicar hexadecimales.

## D-020 · Carga de Leaflet CSS y pines `circleMarker` en `WorldMap`
- **Fecha:** 2026-12-19
- **Estado:** Reemplazada por D-025
- **Decisión:** Importar `leaflet/dist/leaflet.css` únicamente dentro de `src/modules/places/components/WorldMap.tsx` (cargado vía `dynamic(..., { ssr: false })`) y renderizar los pines con `L.circleMarker` (`#F43F5E` con borde blanco) en lugar de los PNG por defecto de Leaflet.
- **Motivo:** Evita cargar estilos de mapa en rutas que no lo usan (como Home) y elimina problemas de resolución de assets de íconos por defecto de Leaflet en Next.js/Turbopack.
- **Consecuencias:** El mapa arranca bloqueado contra scroll accidental en móvil hasta que el usuario toca para interactuar, protegiendo la experiencia táctil.

## D-021 · Tarjetas Satori (`next/og`) con zona segura Story y SEO condicional
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** Generar las tarjetas `og` (`1200×630`) y `story` (`1080×1920`, con `paddingTop`/`paddingBottom` de `260px` respetando la zona segura de 250px) en `src/app/api/card/[slug]/route.tsx` mediante `ImageResponse` de `next/og` y `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800`. En SEO, `generateMetadata` reutiliza `getOrCreateDossier(slug)` (envuelto en `React.cache()`), aplica `robots: { index: false, follow: true }` en expedientes inválidos, bloqueados o vacíos (`totalHits === 0`), y `src/app/sitemap.ts` indexa únicamente registros con `totalHits > 0` ordenados por `views DESC`.
- **Motivo:** Cumplir el stack $0 sin headless browser ni `html2canvas`, proteger el crawl budget de Google y maximizar la legibilidad en WhatsApp e Instagram Stories.
- **Consecuencias:** `ShareBar` usa Web Share API con archivo PNG cuando el dispositivo lo soporta y hace fallback automático a descarga directa.

## D-022 · Vercel Web Analytics
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** Instalar `@vercel/analytics` y montar `<Analytics />` desde `@vercel/analytics/next` en `src/app/layout.tsx`.
- **Motivo:** Métricas de tráfico sin cookies ni costo en Vercel Hobby (Fase 5 del spec).

## D-023 · Logo oficial (`logoPage.png`) e isologo/favicon (`isologo.png`)
- **Fecha:** 2026-12-19
- **Estado:** Vigente (reemplaza D-004)
- **Decisión:** Incorporar `logoPage.png` en `public/logoPage.png` renderizado en `Wordmark` (`inline` a la izquierda del nombre en el `Navbar` y `stacked` arriba del nombre en `HomeHero`), e `isologo.png` como `src/app/icon.png` y `src/app/apple-icon.png` (reemplazando el `favicon.ico` por defecto).
- **Motivo:** Identidad visual propia solicitada por el usuario.

## D-024 · Slots adaptativos, fallback en cascada y `RULES_VERSION = 2`
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** Agregar `SlotStatus<T>` (`exact | fallback | empty`) y `DossierSlots` en `src/types/dossier.ts`, implementar `resolveSlotFallback` / `resolveAsteroidSlot` / `resolveDossierSlots` como funciones puras en `src/lib/rules/slots.ts`, persistir `payload.slots` en Neon/ISR e incrementar `RULES_VERSION` a `2`. En `src/app/[slug]/page.tsx`, expandir automáticamente a `fullWidth` (`lg:col-span-2`) el último módulo de 1 columna cuando el total de módulos de 1 columna visibles es impar.
- **Motivo:** Evitar huecos vacíos en la grilla Bento sin inventar datos ni recalcular estados en cliente.
- **Actualización:** Se retiró el indicador sustituto "Densidad global y variantes" del slot de asteroide. Cuando NASA/JPL no tiene match, el slot queda `empty` y el módulo no se renderiza. La infraestructura genérica (`SlotStatus<T>`, `resolveSlotFallback` y el reacomodamiento de la grilla) se mantiene.
- **Consecuencias:** Los expedientes ya cacheados con `rules_version = 1` se regeneran de forma transparente en su próxima visita, incorporando enlaces a Wikipedia y `payload.slots`.

## D-025 · Migración del mapa a OpenFreeMap Dark con MapLibre GL JS
- **Fecha:** 2026-12-19
- **Estado:** Vigente (reemplaza D-006 y D-020)
- **Decisión:** Reemplazar `leaflet` + `@types/leaflet` + tiles de CARTO por `maplibre-gl` usando únicamente el estilo vectorial oscuro `dark` de **OpenFreeMap** (`https://tiles.openfreemap.org/styles/dark`), manteniendo la protección anti-trampa de scroll en móvil y el encuadre inicial automático de todos los puntos. Importar `maplibre-gl/dist/maplibre-gl.css` únicamente dentro de `WorldMap.tsx` (cargado con `dynamic(..., { ssr: false })`) y servir el worker en `public/maplibre-gl-worker.mjs`.
- **Motivo:** Eliminar la fricción de cuentas/API keys de CARTO y usar mapas vectoriales gratuitos y open source (costo $0, sin API key ni límites).
- **Consecuencias:** Se removieron `leaflet` y `@types/leaflet` de `package.json` y se instaló `maplibre-gl`. Los marcadores se renderizan como nodos DOM coral (`#F43F5E`) con borde blanco y popups construidos con DOM seguro.

## D-026 · Header `bg-surface`, halo `.hero-ambient` en layout y Home con "Sorpréndeme"
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:**
  - `Navbar` usa fondo `bg-surface/95` (`#15171C`) alineado al color de los contenedores de la referencia visual.
  - Se aplica el halo radial `.hero-ambient` a nivel `RootLayout` (`overflow-x: clip` + `::before` acotado a la franja superior para no romper `position: sticky`).
  - La Home incorpora `<Navbar />` sin buscador, elimina el wordmark duplicado del body, actualiza el chip y subtítulo y agrega chips de ejemplo (`Borges`, `García`, `Cortázar`, `Barañao`, `Sarmiento`) más el botón `Sorpréndeme` respaldado por una semilla curada (`src/modules/search/application/surprisePool.ts`) con historial de sesión sin repetición en `sessionStorage` y `router.prefetch` para aprovechar ISR.
- **Motivo:** Coherencia visual entre Home y expedientes, mejor jerarquía con el halo ambiental y una primera impresión curada al explorar apellidos aleatorios sin caer en expedientes vacíos.

## D-027 · Apellidos con guion no matchean sus partes y `RULES_VERSION = 3`
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** `createExactWordRegex` (`src/lib/rules/surname.ts`) deja de usar `\b` y pasa a exigir que el término no esté pegado a letras/dígitos ni a un guion seguido de letra (`(?<!\p{L}-)` y `(?!-\p{L})`), con flags `iu`. Así, "Sarmiento" no matchea "Sarmiento-Suárez" ni "Suárez-Sarmiento". Se sube `RULES_VERSION` a `3` en `src/lib/rules/config.ts`.
- **Motivo:** Crossref asociaba los papers de Rodrigo Sarmiento-Suárez (GBD, The Lancet, ~43.000 citas sumadas) al apellido Sarmiento. El guion era tratado como separador de palabra por `\b`.
- **Consecuencias:**
  - Los expedientes cacheados con `rules_version = 2` se regeneran al visitarlos.
  - Un apellido compuesto con guion ya no aparece al buscar una de sus partes (ej. "Lopez" no matchea "García-López"). Es intencional: se trata como apellido distinto.
  - Los apellidos con espacio (ej. "Sarmiento Suárez") siguen matcheando como antes.
  - `docs/reference/test-apellido.mjs` conserva el regex original con `\b`. Es el script de referencia de pruebas locales y no forma parte de la app.

## D-028 · Gradiente en la tarjeta de música
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** La tarjeta `variant="audio"` de `BentoCard` pasa de `bg-audio` plano a la clase `bg-audio-card`. Mantiene el base `--bg-audio` (`#0B1914`) y le suma el token `--gradient-audio-card` (definido en `src/styles/variables.css`): glow esmeralda `#34D399` arriba a la derecha y teal `#14B8A6` abajo a la izquierda, desvaneciéndose al base. Sigue el mismo patrón que `bg-space-card`.
- **Motivo:** Dar más profundidad y vida al verde, que se veía plano. Se mantiene el modo oscuro único (D-002) y la paleta base.
- **Consecuencias:** Solo cambia la tarjeta de música. `design-system.md` y la spec se actualizaron para reflejar el gradiente.

## D-029 · Preservación de la `ñ` en slugs canónicos y fallback ASCII etiquetado
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** Separar en `src/lib/rules/surname.ts` la normalización visible (`normalizeSurnameInput`, NFC), el slug canónico (`toSurnameSlug`, NFC + minúsculas removiendo tildes vocálicas `á/é/í/ó/ú/ü` pero preservando `ñ` intacta) y la consulta ASCII estricta (`toAsciiFallbackQuery`, `ñ` -> `n`). Decodificar `[slug]` con `safeDecodeSlugSegment` y ejecutar un único `permanentRedirect` (308) determinista sin cascadas hacia el slug canónico. Consultar APIs externas primero con `ñ` intacta; cuando NASA/JPL no devuelva match con `ñ`, permitir `toAsciiFallbackQuery` únicamente como fallback etiquetado (`status: "fallback"` en `DossierSlots.asteroid`, nunca `"exact"`). Ofrecer sugerencia discreta (*"¿Quisiste decir Muñoz?"*) vía `findEnieSuggestion` sin fusionar `/munoz` con `/muñoz`.
- **Motivo:** Evitar colisiones de URL, caché ISR y Neon entre apellidos distintos (`Muñoz` vs `Munoz`/`Munos`) y respetar la grafía real del español.
- **Consecuencias:** `/munoz` y `/muñoz` conviven como expedientes independientes; `/García` o `/GARCIA` redirigen 308 directamente a `/garcia`; GBIF latiniza la base con `toAsciiFallbackQuery` para epítetos binomiales.

## D-030 · Plan SEO Fase 1: `isIndexableDossier`, JSON-LD limpio, `updatedAt` en sitemap y Home sin humo
- **Fecha:** 2026-12-19
- **Estado:** Vigente, salvo el criterio de señal mínima de `isIndexableDossier` (Reemplazada por D-043)
- **Decisión:**
  - Implementar la regla pura `isIndexableDossier` en `src/lib/rules/seo.ts`: exige `totalHits > 0`, al menos un módulo con `status === "exact"` (descartando expedientes 100% fallback) y señal real mínima (2+ módulos `exact`, o `totalHits >= 3`, o 1 hallazgo exacto de alto valor). Aplicarla tanto en `generateMetadata` (`noindex, follow`) como en `src/app/sitemap.ts`.
  - Agregar columna `updatedAt` en `src/lib/db/schema.ts` para emitir `lastModified` real en `sitemap.ts` (con `revalidate = 3600` y deduplicación por `Set`) y `dateModified` en JSON-LD.
  - Endurecer `src/app/robots.ts` (`disallow: ["/api/preview/", "/api/asteroid/"]`) y emitir `X-Robots-Tag: noindex, noimageindex` en `/api/card/[slug]`.
  - Completar metadata global en `src/app/layout.tsx` (sin meta tag `keywords`), mantener el Home sobrio con el `<h1>` minimalista y reemplazar cualquier ranking de popularidad no verificado por una selección curada + "Recientemente indexados" reales desde Neon.
  - Emitir JSON-LD seguro vía `src/components/seo/JsonLd.tsx`: `WebSite` (`SearchAction`) + `Organization` en Home, y `BreadcrumbList` + `CollectionPage` en `[slug]`. Se excluye `FAQPage` automático de Fase 1 y se posterga el directorio `/apellidos/[letra]` para Fase 2.
- **Motivo:** Proteger el crawl budget de Google frente a thin content o fallbacks genéricos, evitar señales de popularidad inventadas y consolidar una base SEO técnica medible antes de escalar hubs en Fase 2.
- **Consecuencias:** Requiere aplicar la columna `updated_at` en Neon (`npm run db:push`) en el próximo despliegue; se agregan tests unitarios en `src/lib/rules/seo.test.ts` y `src/lib/rules/surname.test.ts`.

## D-031 · `RULES_VERSION = 4`, limpieza de caché y sugerencia de Muñoz
- **Fecha:** 2026-12-19
- **Estado:** Vigente (actualiza D-027 en cuanto a la versión de reglas)
- **Decisión:**
  - Subir `RULES_VERSION` de `3` a `4` en `src/lib/rules/config.ts`. Los expedientes guardados con versión anterior se ignoran en la lectura de caché y se regeneran en la próxima visita.
  - La tabla `dossiers` se vació manualmente en Neon antes del deploy de esta versión.
  - La sugerencia entre `ñ` y no-`ñ` se mantiene como enlace discreto, con texto "También existe el expediente de {displayName}". No fusiona ni redirige expedientes: `/munoz` y `/muñoz` siguen siendo independientes.
- **Motivo:** Eliminar filas generadas con la lógica que convertía `ñ` en `n` y las consultas ASCII previas, sin esperar a que cada expediente caduque. El texto anterior ("¿Quisiste decir?") sugería un error de tipeo, y `Muñoz` y `Munoz` son apellidos distintos para el producto.
- **Consecuencias:** Las páginas ya generadas por ISR pueden mostrar metadata vieja hasta que el deploy las regenere o expiren (24 h). Si una visita previa al deploy guardó filas con versión 3, se ignoran y se sobrescriben al visitarlas.

## D-032 · Página `/apellidos`, footer global e imagen OG de la home
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:**
  - Nueva ruta `src/app/apellidos/page.tsx` con `revalidate = 3600`. Lista un enlace por cada expediente que pasa `isIndexableDossier`, obtenido con `getIndexableDossiers()` en `src/lib/dossier.ts`. Tiene metadata propia, canonical `/apellidos` e indexación habilitada.
  - `/apellidos` se agrega a `src/app/sitemap.ts` con `changeFrequency: "daily"`.
  - Nuevo componente `src/components/layout/SiteFooter.tsx` montado en `src/app/layout.tsx`, con un enlace a `/apellidos`. Se quita el footer duplicado de `HomeHero`.
  - Imagen OG de la home generada con `next/og` en `src/app/opengraph-image.tsx` (1200x630), declarada en `openGraph` y `twitter` de `src/app/layout.tsx`.
- **Motivo:** Dar a Google un camino de enlaces hacia todos los expedientes indexables sin depender del sitemap, y que la home se vea bien al compartirla en redes.
- **Consecuencias:** Cuando la lista crezca mucho, se particiona en `/apellidos/[letra]` (hub alfabético, Fase 2). Si no hay expedientes indexables, la página muestra un estado vacío y se mantiene indexable (`robots: index, follow`).

## D-033 · Pack de Stories: gradiente `.hero-ambient`, portada de solo resumen, música y empaquetado anti-vacío
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:**
  - Aplicar en todas las placas de Stories (`src/modules/share/components/storySlides.tsx`) el gradiente dual azul/rojo de `.hero-ambient` sobre `#0B0C0F` (y los gradientes propios `.bg-audio-card` / `.bg-space-card` para Música y Asteroide).
  - Simplificar la placa 1 (`cover`) a un resumen puro: apellido grande centrado + todas las placas de resultados encontrados apiladas verticalmente con ícono SVG y contador (en el mismo orden de `MetricsBar`).
  - Incorporar Música (Deezer con portadas), Especies (GBIF) y TV (TVMaze) al plan de Stories (`src/types/story.ts`, `src/lib/rules/storyPack.ts`), con IDs `cover`, `slide-2`..`slide-5`.
  - Implementar empaquetado dinámico por peso vertical (`packCandidatesIntoSlides`) que junta módulos con pocos datos en una misma placa y expande automáticamente la densidad cuando una sección queda sola, evitando placas medio vacías.
- **Motivo:** Alinear visualmente las Stories con la web, evitar huecos vacíos en apellidos con pocos datos en alguna categoría y asegurar que módulos como Música aparezcan en el pack compartible.
- **Consecuencias:** Los slides se reordenan y combinan dinámicamente según la riqueza real de cada apellido. Los tests en `storyPack.test.ts` y `ShareBar.test.tsx` cubren el nuevo contrato.

## D-033 · Pack de Stories multi-slide (`1080×1920`) con pre-fetch seguro y modal de compartido
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:**
  - Agregar tipos de pack en `src/types/story.ts` y selector puro `buildStoryPackPlan` en `src/lib/rules/storyPack.ts` para generar hasta 4 placas verticales `1080×1920`: `cover`, `people-places`, `culture` (libros + arte en convivencia explícita) y `science-cosmos` (papers + asteroide respetando `SlotStatus` y etiquetas `fallback`). Regla anti-vacío: cualquier slide sin datos suficientes se omite y los activos se renumeran.
  - Extender `src/app/api/card/[slug]/route.tsx` para soportar `?format=story&slide=cover|people-places|culture|science-cosmos` conservando `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800` y `X-Robots-Tag: noindex, noimageindex`.
  - Pre-fetchear imágenes externas en servidor vía `src/modules/share/services/storyImageLoader.ts` con `User-Agent`, timeout de 3 s, validación MIME y conversión a data URL base64, devolviendo `null` con fallback limpio si alguna imagen externa falla.
  - Integrar `StoryPackModal` en `ShareBar` con vista previa en carrusel `snap-x` (`<img>` nativo, sin `next/image`), Web Share multi-archivo (`navigator.canShare({ files })` + `navigator.share({ files })`), descarga secuencial ordenada como fallback y botón de copiar enlace.
- **Motivo:** Permitir compartir un expediente rico en varias placas coherentes para Instagram Stories manteniendo costo $0 (Satori server-side + caché HTTP), sin romper el render ante imágenes externas lentas o bloqueadas y ofreciendo una experiencia confiable en iOS, Android y Desktop.
- **Consecuencias:** `src/app/[slug]/page.tsx` precalcula y envía únicamente `StorySlideDescriptor[]` (metadata liviana) a `ShareBar`. Las placas se generan bajo demanda en `/api/card/[slug]` y se cachean 24 h en CDN.

## D-034 · Traducción ampliada a títulos de papers y nombres comunes de GBIF
- **Fecha:** 2026-12-20
- **Estado:** Vigente. Modifica la regla de traducción de la spec (sección 5) y la regla de UI sobre títulos originales de papers (`.cursor/rules/tuapellido.mdc`, sección 4).
- **Decisión:**
  - La cascada de traducción (Gemini, Groq, OpenRouter) corre en un único batch `translateFieldsBatch` con claves namespaced: `wd:` (descripciones y ubicaciones de Wikidata), `cr:` (títulos de papers de Crossref, por DOI) y `gbif:` (nombre común en inglés de una especie, por key).
  - Títulos de papers: se muestra el título traducido y se conserva el original en `titleOriginal`.
  - GBIF: primero se busca el nombre común en español (`vernacularNames` con `language=spa`). Si no existe pero hay nombre en inglés, se traduce con la cascada.
  - Los nombres científicos nunca se traducen ni se modifican.
- **Motivo:** Pedido explícito del usuario. Los papers y las especies quedan más legibles en español sin perder la referencia original.
- **Consecuencias:**
  - Las traducciones quedan dentro de `payload` en Neon (TTL 30 días), así que un expediente cacheado no vuelve a llamar a los proveedores de traducción.
  - `DossierPayload.meta.translationProvider` sigue indicando el proveedor del batch.
  - Si la traducción falla, se conserva el texto original (fallback silencioso).

## D-035 · Arte: AIC como primaria y Europeana y Smithsonian como complemento
- **Fecha:** 2026-12-20
- **Estado:** Vigente
- **Decisión:**
  - Art Institute of Chicago (con IIIF) sigue siendo la fuente primaria.
  - Si AIC devuelve menos de 3 obras (`ART_FALLBACK_THRESHOLD`), se consultan Europeana y Smithsonian Open Access en paralelo, dentro de la misma request, con timeout de 4 s cada una.
  - Solo se aceptan imágenes con licencia CC0 o dominio público. Se deduplica por título, artista y año. El resultado se limita a 6 ítems (`ART_MAX_ITEMS`).
  - Si falta `EUROPEANA_API_KEY` o `SMITHSONIAN_API_KEY`, ese proveedor devuelve lista vacía sin lanzar error.
- **Motivo:** Enriquecer expedientes con pocas obras sin inflar la galería ni bloquear el ISR con fuentes lentas.
- **Consecuencias:**
  - Peor caso de latencia en frío: AIC (6 s) más el complemento (4 s), aproximadamente 10 s. Hay que validar el límite de duración de la función en Vercel Hobby.
  - El timeout de 4 s de los complementos está dentro del límite de 6 s de la regla general.

## D-036 · Libros: Open Library con complemento de Internet Archive
- **Fecha:** 2026-12-20
- **Estado:** Vigente
- **Decisión:** Open Library e Internet Archive se consultan en paralelo con `Promise.allSettled`. Internet Archive no requiere key y tiene timeout de 4 s. El resultado combinado se deduplica por título, autor y año y se limita a 6 ítems (`BOOKS_MAX_ITEMS`). La diversidad de 2 por autor sigue aplicando a Open Library.
- **Motivo:** Más cobertura de libros sin inflar el Bento ni la slide combinada de Libros y Arte.
- **Consecuencias:** Un libro de Internet Archive se etiqueta con `origin: "internet-archive"` y no cuenta como fuente primaria en el umbral de APIs caídas.

## D-037 · Música: iTunes como complemento de Deezer
- **Fecha:** 2026-12-20
- **Estado:** Vigente
- **Decisión:**
  - iTunes Search API se consulta solo si Deezer aporta menos de 3 pistas (`MUSIC_COMPLEMENT_THRESHOLD`).
  - Las pistas de iTunes no tienen reproductor: la acción principal es el enlace a la tienda (`storeUrl`) y `hasPreview` queda en `false`.
  - No se persiste ninguna URL de preview de iTunes, igual que con Deezer (regla de la sección 1 del `.mdc`).
- **Motivo:** Más música por expediente y un enlace de compra útil, sin depender de URLs temporales de audio.
- **Consecuencias:** El caché por slug guarda `trackId`, metadata y `storeUrl` dentro del payload.

## D-038 · `RULES_VERSION = 5` y estado de origen por slot
- **Fecha:** 2026-12-20
- **Estado:** Vigente (actualiza D-024 en cuanto al uso del estado `fallback`)
- **Decisión:**
  - Subir `RULES_VERSION` a `5` en `src/lib/rules/config.ts`. El payload cambia de forma (`origin` por ítem, `titleOriginal`, `matchedVariant`, `commonNameEs`, `storeUrl`), y los expedientes con versión anterior se regeneran al visitarlos.
  - Cada slot calcula `mode` (`primary` | `fallback` | `merged`) y `sources` a partir del origen de sus ítems. `merged` conserva el estado `exact` porque cada ítem sí matchea el apellido. `fallback` se usa solo cuando la fuente primaria no aporta nada y el resultado viene de un complemento etiquetado.
  - El asteroide NASA/JPL no cambia: solo puede ser `exact` o `empty`.
  - Para el umbral de 4 o más APIs caídas solo cuentan las fuentes primarias. Los complementos fallidos no bloquean la persistencia.
- **Motivo:** Que la UI y las Stories puedan rotular el origen de cada dato sin mentir sobre el tipo de match.
- **Consecuencias:** Los expedientes con `rules_version = 4` se ignoran en la lectura de caché y se regeneran en la próxima visita.

## D-039 · Actualización de modelos de traducción (`gemini-3.5-flash-lite` y `openai/gpt-oss-20b`)
- **Fecha:** 2026-12-20
- **Estado:** Vigente
- **Decisión:** Actualizar en `src/lib/ai/translate.ts` el modelo de Gemini de `gemini-2.5-flash` (con `thinkingBudget: 0`) a `gemini-3.5-flash-lite` (sin `thinkingConfig`), y el modelo de Groq de `llama-3.1-8b-instant` a `openai/gpt-oss-20b`.
- **Motivo:** Ambos modelos anteriores devolvían `404` por deprecación/retiro en sus proveedores, haciendo que la cascada cayera en `provider: "none"` y dejara títulos de papers y descripciones sin traducir.
- **Consecuencias:** Ambos proveedores responden en ~900 ms con JSON válido. Los expedientes ya guardados con `provider: "none"` pueden limpiarse con `npm run db:clear -- <apellido>` para regenerarlos traducidos.

## D-040 · Vista previa bajo demanda para pistas de iTunes (`/api/preview/itunes/[id]`)
- **Fecha:** 2026-12-20
- **Estado:** Vigente (actualiza D-037 en cuanto a reproducción de pistas de iTunes)
- **Decisión:**
  - Guardar el ID numérico original de iTunes en `MusicTrack.itunesTrackId` (nunca la `previewUrl`) y marcar `hasPreview: Boolean(track.previewUrl)`.
  - Obtener el audio AAC de 30 s bajo demanda al tocar Play mediante `/api/preview/itunes/[id]` (`itunes.apple.com/lookup?id=...&entity=song`, `Cache-Control: no-store`).
  - Mantener siempre visible el enlace a la tienda (`storeUrl`, "Ver en tienda ↗" / "Tienda ↗") junto al reproductor.
- **Motivo:** Permitir escuchar las pistas de iTunes directamente en la página sin violar la restricción de no persistir URLs temporales de audio en Neon, cumpliendo además con la redirección a la tienda de Apple/iTunes.
- **Consecuencias:** `useDeezerPlayer` resuelve el endpoint según `origin` (`deezer` → `/api/preview/[id]`, `itunes` → `/api/preview/itunes/[id]`), manteniendo la regla de un solo audio sonando a la vez.

## D-041 · Verificación de Google Search Console por archivo HTML
- **Fecha:** 2026-12-21
- **Estado:** Vigente
- **Decisión:**
  - Registrar `tuapellido.fun` en Google Search Console como propiedad de tipo **Prefijo de URL** (`https://tuapellido.fun`) y verificarla con el archivo `public/googlecee1092845d3650e.html` (método HTML de Google).
  - El archivo se sirve en la raíz del sitio (`https://tuapellido.fun/googlecee1092845d3650e.html`) sin tocar código ni `metadata`.
  - Después de verificar, enviar `https://tuapellido.fun/sitemap.xml` en la sección *Sitemaps*.
- **Motivo:** Cerrar el pendiente de SEO Fase 1 (D-030 a D-032) sin agregar dependencias ni código de runtime. Los archivos de `public/` no pasan por `src/app/[slug]`, así que no interfieren con el ISR de los expedientes.
- **Consecuencias:** No borrar `public/googlecee1092845d3650e.html`: si se elimina, Google puede dejar de considerar verificada la propiedad en la próxima comprobación. La propiedad de tipo *Dominio* no usa este archivo; si se crea, la verificación va por registro TXT en DNS.

## D-042 · Logo e isologo de prueba (logoPage2.png / isologo2.png)
- **Fecha:** 2026-12-21
- **Estado:** Vigente (actualiza D-023 solo en los assets usados; D-023 queda como historial)
- **Decisión:**
  - Wordmark renderiza public/logoPage2.png (copia de src/assets/logoPage2.png) en lugar de logoPage.png.
  - isologo2.png (copia de src/assets/isologo2.png) reemplaza a src/app/icon.png y src/app/apple-icon.png como favicon e icono de Apple.
- **Motivo:** Comparar una segunda propuesta de logo e isologo antes de decidir cuál queda como oficial.
- **Consecuencias:** Los archivos originales (public/logoPage.png, src/assets/isologo.png, src/assets/logoPage.png) se mantienen para poder volver atrás. Si se confirma el nuevo logo, registrar una decisión que lo marque como definitivo y actualizar D-023.

## D-043 · Elegibilidad de indexación: forma del slug, blocklist técnica y densidad mínima
- **Fecha:** 2026-12-23
- **Estado:** Vigente (reemplaza el criterio de señal mínima de D-030)
- **Decisión:**
  - `src/lib/rules/slugPolicy.ts` concentra `RESERVED_SLUGS`, la blocklist de rutas técnicas y de scanners (`NON_SURNAME_SLUGS`, comparada contra el slug completo), la blocklist local de moderación (antes en `src/lib/ai/moderation.ts`) e `isIndexableSlug`, que exige un slug canónico con forma de apellido.
  - `isIndexableDossier` exige `totalHits > 0`, al menos 2 módulos no vacíos (`MIN_INDEXABLE_SECTIONS`) y al menos uno `exact`. Un único módulo ya no alcanza, aunque sea persona, lugar o asteroide.
  - `isIndexableDossierEntry` (slug + densidad) se aplica en `generateMetadata`, `/apellidos`, "Recientemente indexados" y los expedientes relacionados. `isSitemapEligibleDossier` suma `totalHits` y `expiresAt` vigentes para el sitemap.
  - `/sitemap.xml` responde con `Vary: Accept-Encoding`, configurado en `next.config.ts`.
- **Motivo:** Bots y scanners generaron expedientes para rutas como `/auth`, `/tokenomics` o `/how-to-buy`, que terminaban publicados en el sitemap.
- **Consecuencias:** Los expedientes no elegibles se siguen renderizando y cacheando igual, con `noindex, follow` y canonical propio. No cambia `RULES_VERSION` ni se borran filas. Apellidos reales que coincidan con la blocklist (ej. `New`, `Ca`) no se indexan. Los SQL de auditoría y purga (`scripts/sql/`) duplican las listas y deben actualizarse junto con el código.
