# Setup y Funcionamiento — tuapellido.fun

Cómo instalar, correr y verificar el proyecto en local. Las decisiones que justifican cada paso están en [`docs/decisions.md`](./decisions.md).

---

## 1. Requisitos

- **Node.js:** 22.x (verificado con `v22.23.4`).
- **npm:** 10.x (verificado con `10.9.9`).
- **Git:** el repo ya está inicializado.

## 2. Instalación desde cero

```powershell
cd c:\dev\tuapellido
npm install
```

Si se reinstala desde cero, las dependencias que se agregaron manualmente son:

```powershell
npm install drizzle-orm @neondatabase/serverless maplibre-gl lucide-react @vercel/analytics
npm install -D drizzle-kit vitest @types/node@^22 @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom @vitejs/plugin-react eslint@^9
```

## 3. Variables de entorno

Archivo: `.env.local` en la raíz. Está ignorado por git (`.env*` en `.gitignore`). **Nunca commitear valores reales.**

| Variable | Estado | Para qué |
| :--- | :--- | :--- |
| `DATABASE_URL` | Presente | Connection string de Neon (PostgreSQL). |
| `GEMINI_API_KEY` | Presente | Traducción (1er proveedor). |
| `GROQ_API_KEY` | Presente | Traducción (2do proveedor). |
| `OPENROUTER_API_KEY` | Presente | Traducción (3er proveedor). |
| `OPENAI_API_KEY` | Presente | Moderación (`omni-moderation-latest`). |
| `NEXT_PUBLIC_SITE_URL` | Presente | URL pública (`https://tuapellido.fun`). |
| `CROSSREF_MAILTO` | Presente | Email de contacto para Crossref (polite pool). |
| `EUROPEANA_API_KEY` | Opcional | Complemento de Arte (Europeana, D-035). Key gratuita de la API de Europeana (wskey). Sin key, el proveedor se omite sin error. |
| `SMITHSONIAN_API_KEY` | Opcional | Complemento de Arte (Smithsonian Open Access, D-035). Key gratuita de api.data.gov. Sin key, el proveedor se omite sin error. |

Las claves de traducción son opcionales: si falta una, el sistema salta a la siguiente sin error. Las claves de Europeana y Smithsonian también son opcionales: sin ellas, el slot de Arte usa solo Art Institute of Chicago.

Dónde conseguirlas: Gemini (`aistudio.google.com/app/apikey`), Groq (`console.groq.com/keys`), OpenRouter (`openrouter.ai/settings/keys`), OpenAI (`platform.openai.com/api-keys`).

## 4. Scripts disponibles

| Comando | Qué hace |
| :--- | :--- |
| `npm run dev` | Servidor de desarrollo en `http://localhost:3000`. |
| `npm run build` | Build de producción (valida compilación y TypeScript). |
| `npm start` | Corre el build de producción. |
| `npm run lint` | ESLint sobre el proyecto. |
| `npm test` | Corre la suite completa de Vitest: `backend` (`*.test.ts` en `node`) y `frontend` (`*.test.tsx` en `jsdom` + Testing Library). |
| `npm run test:watch` | Corre Vitest en modo watch. |
| `npm run db:push` | Sincroniza `src/lib/db/schema.ts` contra Neon (`drizzle-kit push`). |
| `npm run db:generate` | Genera migraciones SQL con Drizzle Kit. |
| `npm run db:studio` | Abre Drizzle Studio sobre la base de datos. |
| `npm run db:clear -- <apellido>` | Elimina de Neon el expediente cacheado de uno o más apellidos (normaliza el slug automáticamente). |
| `npm run db:count -- [DD/MM/YYYY]` | Cuenta y lista los nuevos apellidos creados en Neon a partir de la fecha indicada (por defecto `21/12/2026`). |

SQL manual para el editor de Neon (D-043), no se ejecuta desde npm:

- `scripts/sql/sitemap-audit.sql`: solo lectura. Lista las filas de `dossiers` que quedan fuera del sitemap, con el motivo.
- `scripts/sql/sitemap-purge.sql`: destructivo. Purga la blocklist técnica; termina en `ROLLBACK` hasta que se cambie por `COMMIT`.

## 5. Verificación rápida

```powershell
npm run build
```

Resultado esperado: `Compiled successfully` y las rutas `/` y `/_not-found` generadas como estáticas.

## 6. Configuración de Next.js

Archivo: `next.config.ts`.

- `cacheComponents: false` (ver D-008). No activar: rompe `export const revalidate = 86400`.
- `partialPrefetching` no está configurado (depende de `cacheComponents`).
- Regla de Tailwind para CSS vía `@tailwindcss/turbopack`.
- `headers()` define `Vary: Accept-Encoding` para `/sitemap.xml` (D-043).

## 7. Estructura del repo

```text
.
├── .cursor/rules/tuapellido.mdc   # Reglas obligatorias para el asistente
├── docs/
│   ├── tuapellido-fun-spec.md     # Spec técnica y visual (fuente de verdad)
│   ├── design-system.md           # Tokens, tipografía y layout Bento
│   ├── decisions.md               # Registro de decisiones
│   ├── setup.md                   # Este archivo
│   └── reference/
│       ├── diseño.jpeg            # Mockup visual de referencia
│       ├── test-apellido.mjs      # Lógica validada de las 9 APIs
│       └── asteroid-orbit-demo.html
├── src/                           # Código de la app (arquitectura modular)
│   ├── app/                       # Solo rutas de Next.js, ISR y endpoints API
│   ├── components/                # UI general reutilizable
│   ├── hooks/                     # Hooks compartidos
│   ├── styles/                    # Estilos globales, variables y fuentes
│   ├── lib/                       # Transversal: db/, ai/, rules/, dossier.ts
│   ├── types/                     # Contrato global (dossier.ts)
│   └── modules/                   # Módulos por dominio (main/, components/, application/, services/, types/)
├── public/                        # Assets estáticos
├── AGENTS.md                      # Generado por el scaffold de Next.js
├── next.config.ts
├── package.json
├── .env.local                     # Claves locales (no versionado)
└── README.md
```

## 8. Deploy en Vercel, DNS y Web Analytics

- **Hosting:** Vercel Hobby conectado a `origin/main` (deploy automático en cada push).
- **Variables de entorno en Vercel:** replicar las 7 variables de la sección 3 en *Settings → Environment Variables* (Production).
- **Base de datos:** correr `npm run db:push` contra la instancia de Neon configurada en `DATABASE_URL`. Antes del deploy que incluye `updated_at` (D-030) y `RULES_VERSION = 4` (D-031) este paso es obligatorio: sin la columna, el sitemap, `/apellidos` y "Recientemente indexados" fallan en silencio. Verificación: `SELECT column_name FROM information_schema.columns WHERE table_name = 'dossiers';` debe incluir `updated_at`.
- **Verificación de Google Search Console:** archivo `public/googlecee1092845d3650e.html` (propiedad de tipo *Prefijo de URL*, D-041). Debe quedar desplegado en `https://tuapellido.fun/googlecee1092845d3650e.html`. No borrarlo.
- **Dominio y SSL:** dominio `tuapellido.fun` en Hostinger apuntado a Vercel (registro `A` / `CNAME` según panel de Vercel) con SSL automático activo.
- **Web Analytics:** componente `<Analytics />` de `@vercel/analytics/next` montado en `src/app/layout.tsx`; habilitar en el panel de Vercel (*Analytics → Enable*).

## 9. Estado actual

- **Fase 1 completada:** `.env.example`, `src/types/dossier.ts`, Drizzle ORM + Neon (`drizzle.config.ts`, `src/lib/db/schema.ts`, `src/lib/db/index.ts`, tabla `dossiers` en Neon), capa pura `src/lib/rules/` (`config.ts`, `surname.ts`, `filters.ts`) y tests unitarios con Vitest.
- **Fase 2 completada:** `src/lib/http.ts`, los 9 servicios externos en `src/modules/<modulo>/services/`, moderación + cascada de traducción en `src/lib/ai/`, orquestador `getOrCreateDossier` en `src/lib/dossier.ts` con `React.cache()` y caché versionado en Neon, y tests de backend (`*.test.ts`).
- **Fase 3 completada:** Home (`/`), `loading.tsx`, `/[slug]/page.tsx` con ISR 24h, los 9 módulos visuales del expediente (`places` con Leaflet CARTO Dark Matter + Esri, `asteroid` con SVG orbital NASA, `music` con `/api/preview/[id]`, `people` con enlace a Wikipedia, `science`, `species`, `art`, `books`, `tv`) y tests de frontend (`*.test.tsx`).
- **Fase 4 completada:** `/api/card/[slug]` (`next/og` para `og` 1200×630 y `story` 1080×1920 con zona segura de 250px), `ShareBar` (WhatsApp Wordle + Web Share API / descarga PNG + copiar link), `generateMetadata`, `sitemap.ts` y `robots.ts`.
- **Fase 5 completada:** `@vercel/analytics`, ESLint v9, deploy en Vercel con dominio `tuapellido.fun` + SSL y smoke checks en producción.
- **SEO Fase 1 completada (D-029 a D-032):** normalización de `ñ` con redirect 308 canónico, `isIndexableDossier` aplicado en metadata y sitemap, JSON-LD (`WebSite`, `Organization`, `BreadcrumbList`, `CollectionPage`), página `/apellidos` con footer global, imagen OG de la home y `robots.ts`/`X-Robots-Tag` endurecidos. Verificación de Search Console por archivo HTML en `public/` (D-041); queda pendiente el deploy y el envío del sitemap.
