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
npm install drizzle-orm @neondatabase/serverless leaflet lucide-react
npm install -D drizzle-kit @types/leaflet vitest @types/node@^22 @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom @vitejs/plugin-react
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
| `NEXT_PUBLIC_SITE_URL` | **Falta** | URL pública (`https://tuapellido.fun`). Ver D-014. |
| `CROSSREF_MAILTO` | **Falta** | Email de contacto para Crossref. Ver D-014. |

Las claves de traducción son opcionales: si falta una, el sistema salta a la siguiente sin error.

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

## 8. Estado actual

- Scaffold de Next.js listo, build verificado.
- Sistema de diseño base implementado: `src/styles/` (`variables.css`, `reset.css`, `fonts.ts`, `fonts.css`, `globals.css`) conectado a `src/app/layout.tsx`, `lucide-react` + `src/components/icons/`, y componentes generales en `src/components/` (`layout/`, `ui/`, `index.ts`).
- **Fase 1 completada:** `.env.example`, `src/types/dossier.ts`, Drizzle ORM + Neon (`drizzle.config.ts`, `src/lib/db/schema.ts`, `src/lib/db/index.ts`, tabla `dossiers` creada en Neon), capa pura `src/lib/rules/` (`config.ts`, `surname.ts`, `filters.ts`) y tests unitarios con Vitest.
- **Fase 2 completada:** `src/lib/http.ts`, los 9 servicios externos en `src/modules/<modulo>/services/`, moderación + cascada de traducción en `src/lib/ai/`, orquestador `getOrCreateDossier` en `src/lib/dossier.ts` con `React.cache()` y caché versionado en Neon, y tests de backend (`*.test.ts`).
- Página `src/app/page.tsx` con el template por defecto (se reemplaza en Fase 3).
