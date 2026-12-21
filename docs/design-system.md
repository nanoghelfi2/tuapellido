# Sistema de Diseño — tuapellido.fun (Dark-Only Editorial Bento)

Referencia visual oficial: `docs/reference/diseño.jpeg`.
El producto usa **exclusivamente modo oscuro** (sin toggle claro/oscuro, sin `next-themes`, sin variantes `prefers-color-scheme`).

---

## 1. Paleta y Tokens de Color

| Token                    | Hex       | Uso                                                         |
| :----------------------- | :-------- | :---------------------------------------------------------- |
| `--bg-canvas`            | `#0B0C0F` | Fondo general de la aplicación                              |
| `--bg-surface`           | `#15171C` | Tarjetas principales de la grilla Bento                     |
| `--bg-surface-elevated`  | `#1B1E26` | Sub-tarjetas (personas, filas de lugares, barras)           |
| `--bg-space`             | `#070B18` | Tarjeta orbital del asteroide (NASA)                        |
| `--bg-audio`             | `#0B1914` | Base del reproductor de música (oscuro con tinte esmeralda) |
| `--gradient-audio-card`  | (gradiente) | Capa sobre `--bg-audio`: glow esmeralda `#34D399` arriba a la derecha y teal `#14B8A6` abajo a la izquierda, desvaneciéndose al base |
| `--border-subtle`        | `#27272A` | Bordes hairline de tarjetas y divisores                     |
| `--text-primary`         | `#FFFFFF` | Wordmark, títulos de sección, apellido hero, métricas clave |
| `--text-secondary`       | `#E2E8F0` | Descripciones biográficas, subtítulos, textos activos       |
| `--text-muted`           | `#CBD5E1` | Metadatos (fechas, ediciones, conteos, íconos secundarios)  |
| `--accent-indigo`        | `#6366F1` | Botón principal "Investigar", acentos de marca              |
| `--accent-indigo-bright` | `#A5B4FC` | `.fun` en el wordmark y badges de alto contraste            |
| `--accent-cyan`          | `#38BDF8` | Órbita y destellos en el diagrama del asteroide             |
| `--accent-coral`         | `#F43F5E` | Pines del mapa y marcadores de alerta/destacado             |
| `--accent-whatsapp`      | `#16A34A` | Acción primaria de compartir en WhatsApp                    |

---

## 2. Tipografía y Contraste

- **Familia única:** Sans-serif geométrica moderna (`Plus Jakarta Sans` o `Inter` / `Space Grotesk` vía `next/font/google`). **No usar serifas** en el layout principal.
- **Jerarquía y contraste mínimo:**
  - Hero (`/[slug]`): `clamp(2.5rem, 6vw, 4.5rem)`, peso `800`, tracking ajustado, `#FFFFFF`.
  - Encabezados de tarjeta: `1.125rem`–`1.25rem`, peso `700`, `#FFFFFF`.
  - Cuerpo y bios: `0.9375rem`, interlineado `1.5`, `#E2E8F0`.
  - Metadatos y etiquetas: `0.8125rem`, `#CBD5E1` (evitar grises por debajo de `#94A3B8` sobre `#15171C`).
  - Tabular nums (`font-variant-numeric: tabular-nums`) en citas, coordenadas, UA, tiempos de audio y contadores.

---

## 3. Layout y Grilla Bento

- **Contenedor:** `max-w-7xl mx-auto px-4 sm:px-6 lg:px-8`.
- **Radio de bordes:** `20px`–`24px` (`rounded-3xl`) en tarjetas Bento; `12px` en sub-tarjetas; `9999px` en pills y botones de acción.
- **Navbar superior:** Fondo de contenedor (`#15171C` / `bg-surface/95`) con borde inferior `#27272A`. Wordmark `tuapellido.fun` a la izquierda (`tuapellido` en `#FFFFFF`, `.fun` en `#A5B4FC`); en la Home se muestra sin buscador y en `/[slug]` incluye buscador redondeado + botón `Investigar` a la derecha.
- **Halo ambiental global (`.hero-ambient`):** Aplicado a nivel `RootLayout` detrás del título superior en todas las vistas, usando gradiente radial índigo que se desvanece suavemente hacia `#0B0C0F`.
- **Barra de métricas unificada:** Una sola franja segmentada con divisores finos (`#27272A`) e íconos monocromáticos (`#CBD5E1`), evitando pills multicolores sueltas.
- **Filas del expediente:**
  1. **Mapa + Asteroide:** Mapa interactivo (MapLibre GL JS con **OpenFreeMap** modo oscuro + lista con acceso a Street View) y tarjeta orbital NASA (`AsteroidOrbitSvg.tsx`) con chips de métricas.
  2. **Personas destacadas:** Grilla horizontal/adaptativa de sub-tarjetas con retrato, rol, bio corta y enlace a Wikipedia.
  3. **Museo y Arte + Libros:** Galería de obras con **marco/superficie neutra sutil** para que no floten sobre `#15171C`, y estante de portadas con año y cantidad de ediciones.
  4. **Ciencia y Papers + Música:** Resumen de citas + listado de papers, y reproductor con pista activa, ecualizador/progreso y cola de temas.
  5. **Barra de compartir:** WhatsApp (`#16A34A`), Crear Story y Copiar link.

---

## 4. Componentes Clave y Restricciones

- **Imágenes externas:** Usar `<img>` nativo (no `next/image` para URLs de APIs externas).
- **Mapas:** Cargar `WorldMap` (MapLibre GL JS + OpenFreeMap Dark) con `dynamic(..., { ssr: false })`.
- **Tarjetas Satori (`/api/card/[slug]`):** Respetar el mismo fondo oscuro (`#0B0C0F` / `#15171C`), apellido en `#FFFFFF`, acentos `#A5B4FC` / `#38BDF8` y headers `Cache-Control` / `s-maxage=86400`.
- **Estados vacíos y moderación:** Mantener el mismo marco oscuro con mensaje neutral y sin exponer `noindex` en la UI.
- **Footer global (`SiteFooter`):** Montado en `src/app/layout.tsx` para todas las páginas. Texto secundario `text-text-muted` con enlace a `/apellidos` en `text-text-primary` al hacer hover. Reemplaza el footer que tenía la home.
- **Imagen OG de la home (`opengraph-image.tsx`):** Misma paleta que las tarjetas de expediente (`#0B0C0F` / `#15171C` / `#A5B4FC`), 1200x630, generada con `next/og`.
- **Slots adaptativos y fallback en cascada:** Cada módulo declara `SlotStatus<T>` (`exact | fallback | empty`) resuelto en servidor y persistido en el `payload` cacheado por Neon/ISR. El asteroide NASA/JPL solo admite `exact` o `empty`: si no hay match, el módulo no se renderiza y no se muestra ningún indicador sustituto. Si queda un número impar de tarjetas de 1 columna visibles en la grilla Bento (`lg:grid-cols-2`), la última tarjeta se expande a `lg:col-span-2` para no dejar huecos vacíos.
