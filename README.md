# tuapellido.fun — Expediente Curioso de Apellidos

Aplicación web que genera un expediente visual y compartible sobre cualquier apellido combinando 9 APIs públicas globales (lugares, personas, asteroides de la NASA, especies biológicas, arte, papers científicos, TV, libros y música).

> **Estado:** Pre-implementación. Este repositorio contiene actualmente la especificación técnica, las reglas de arquitectura y los prototipos de referencia listos para inicializar el proyecto siguiendo el roadmap por fases.

---

## Rutas públicas de SEO

- `/` (home), `/[slug]` (expediente, con redirect 308 al slug canónico y `ñ` preservada), `/apellidos` (índice de expedientes indexables).
- `/sitemap.xml` y `/robots.txt` generados desde `src/app/sitemap.ts` y `src/app/robots.ts`.
- Detalle de las decisiones en [`docs/decisions.md`](./docs/decisions.md) (D-029 a D-032).

---

## Mapa de documentación

Orden recomendado de lectura antes de generar código:

| Archivo                                                                                | Rol                          | Cuándo consultarlo                                                                                                                                                                                          |
| :------------------------------------------------------------------------------------- | :--------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| [`docs/tuapellido-fun-spec.md`](./docs/tuapellido-fun-spec.md)                         | **Especificación completa**  | Fuente principal de verdad: arquitectura (Next.js + ISR + Neon/Drizzle), contratos TypeScript, capa `src/lib/rules/`, diseño editorial Bento, Satori, `.env.example`, edge cases y roadmap en 5 fases.      |
| [`.cursor/rules/tuapellido.mdc`](./.cursor/rules/tuapellido.mdc)                       | **Reglas de Cursor**         | Restricciones técnicas obligatorias del proyecto (solo modo oscuro, `<img>` nativo, Leaflet sin SSR, `React.cache()`, separación de heurísticas). Se carga automáticamente en cada chat de Cursor. |
| [`docs/design-system.md`](./docs/design-system.md)                                     | **Sistema de diseño**        | Tokens de color, tipografía, grilla Bento y componentes clave del modo oscuro. Respaldado por la referencia visual `docs/reference/diseño.jpeg`. |
| [`docs/decisions.md`](./docs/decisions.md)                                             | **Registro de decisiones**   | Historial de decisiones importantes (stack, diseño, configuración) con estado (`Vigente` / `Pendiente`). Consultarlo antes de cambiar algo. |
| [`docs/setup.md`](./docs/setup.md)                                                     | **Setup y funcionamiento**   | Cómo instalar, correr y verificar el proyecto; variables de entorno; scripts y estructura del repo. |
| [`docs/reference/test-apellido.mjs`](./docs/reference/test-apellido.mjs)               | **Referencia de las 9 APIs** | Lógica ya validada en Node.js para consultar y limpiar cada servicio externo. Base para portar `src/lib/services/` y `src/lib/rules/` en la **Fase 2**.                                                     |
| [`docs/reference/asteroid-orbit-demo.html`](./docs/reference/asteroid-orbit-demo.html) | **Prototipo SVG de la NASA** | Referencia visual y matemática del diagrama orbital animado. Base para portar `AsteroidOrbitSvg.tsx` en la **Fase 3**.                                                                                      |

---

## Estructura actual

```text
.
├── .cursor/
│   └── rules/
│       └── tuapellido.mdc
├── docs/
│   ├── tuapellido-fun-spec.md
│   └── reference/
│       ├── test-apellido.mjs
│       └── asteroid-orbit-demo.html
└── README.md
```
