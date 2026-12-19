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
- **Estado:** Vigente
- **Decisión:** Navbar con wordmark `tuapellido.fun` (`tuapellido` en `#FFFFFF`, `.fun` en `#A5B4FC`) + buscador + botón `Investigar`. Sin logo/isotipo.
- **Motivo:** Pedido explícito del usuario, para mantener la barra limpia.

## D-005 · Densidad Bento y orden de módulos en `/[slug]`
- **Fecha:** 2026-12-19
- **Estado:** Vigente, con diferencias abiertas (ver D-012).
- **Decisión:** Barra de métricas unificada; mapa + lista de lugares con Street View; asteroide NASA con chips orbitales; personas con rol y enlace; galería de arte con marco neutro; estante de libros con ediciones; papers con citas; reproductor de música con lista de temas.
- **Motivo:** Alinear la spec con el diseño de referencia `docs/reference/diseño.jpeg`.

## D-006 · Mapa con CARTO Dark Matter por defecto
- **Fecha:** 2026-12-19
- **Estado:** Vigente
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
- **Estado:** `Pendiente`
- **Descripción:** Al comparar `docs/design-system.md` y `docs/reference/diseño.jpeg` con la spec se encontraron estas diferencias:
  1. **Módulos ausentes en la imagen:** `Biología y Especies` y `TV y Series` están en la spec (módulos 6 y 9), pero no aparecen en el diseño.
  2. **Buscador repetido al pie:** la spec lo pide; la imagen solo muestra la barra de compartir.
  3. **Misiones pendientes:** la spec la define como caja punteada para módulos vacíos; la imagen no la muestra (puede ser normal con datos completos).
  4. **Fuente:** `design-system.md` ofrece `Plus Jakarta Sans`, `Inter` o `Space Grotesk`. La spec fija `Plus Jakarta Sans`.
  5. **Enlace de personas:** el diseño dice "Wikipedia", pero `WikidataEntity.url` apunta a Wikidata.
  6. **Badge "Expediente global"** sobre el título: aparece en la imagen, no en la spec.
- **Decisión requerida del usuario:** confirmar para cada punto si el diseño o la spec manda.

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
- **Estado:** `Pendiente`
- **Descripción:** `.env.local` no tiene `NEXT_PUBLIC_SITE_URL` (`https://tuapellido.fun`) ni `CROSSREF_MAILTO`, que la spec exige. Sin `CROSSREF_MAILTO` no se puede enviar el `mailto` en Crossref.

## D-015 · Warnings de ESLint y vulnerabilidades pendientes
- **Fecha:** 2026-12-19
- **Estado:** `Pendiente`
- **Descripción:**
  - `eslint@10` genera warnings de peer dependency con `eslint-config-next@16.5.3`, que espera ESLint 9. El build pasa igual.
  - `npm audit` reporta 4 vulnerabilidades moderadas. No se corrió `npm audit fix --force` porque implica cambios breaking.
- **Opciones:** bajar ESLint a 9, o dejarlo hasta la Fase 5.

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
- **Estado:** Vigente
- **Decisión:** Importar `leaflet/dist/leaflet.css` únicamente dentro de `src/modules/places/components/WorldMap.tsx` (cargado vía `dynamic(..., { ssr: false })`) y renderizar los pines con `L.circleMarker` (`#F43F5E` con borde blanco) en lugar de los PNG por defecto de Leaflet.
- **Motivo:** Evita cargar estilos de mapa en rutas que no lo usan (como Home) y elimina problemas de resolución de assets de íconos por defecto de Leaflet en Next.js/Turbopack.
- **Consecuencias:** El mapa arranca bloqueado contra scroll accidental en móvil hasta que el usuario toca para interactuar, protegiendo la experiencia táctil.

## D-021 · Tarjetas Satori (`next/og`) con zona segura Story y SEO condicional
- **Fecha:** 2026-12-19
- **Estado:** Vigente
- **Decisión:** Generar las tarjetas `og` (`1200×630`) y `story` (`1080×1920`, con `paddingTop`/`paddingBottom` de `260px` respetando la zona segura de 250px) en `src/app/api/card/[slug]/route.tsx` mediante `ImageResponse` de `next/og` y `Cache-Control: public, s-maxage=86400, stale-while-revalidate=604800`. En SEO, `generateMetadata` reutiliza `getOrCreateDossier(slug)` (envuelto en `React.cache()`), aplica `robots: { index: false, follow: true }` en expedientes inválidos, bloqueados o vacíos (`totalHits === 0`), y `src/app/sitemap.ts` indexa únicamente registros con `totalHits > 0` ordenados por `views DESC`.
- **Motivo:** Cumplir el stack $0 sin headless browser ni `html2canvas`, proteger el crawl budget de Google y maximizar la legibilidad en WhatsApp e Instagram Stories.
- **Consecuencias:** `ShareBar` usa Web Share API con archivo PNG cuando el dispositivo lo soporta y hace fallback automático a descarga directa.
