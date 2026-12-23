-- Auditoría (SOLO LECTURA): filas de `dossiers` que quedan fuera del sitemap y por qué.
-- Replica isSitemapEligibleDossier (src/lib/rules/seo.ts y slugPolicy.ts, D-043).
-- La fuente de verdad es el código TypeScript: si cambia, actualizar este archivo.

WITH base AS (
  SELECT
    slug, display_name, total_hits, views, updated_at, expires_at,
    string_to_array(slug, '-') AS tokens,
    (
      (jsonb_array_length(COALESCE(payload->'places',  '[]'::jsonb)) > 0)::int
    + (jsonb_array_length(COALESCE(payload->'people',  '[]'::jsonb)) > 0)::int
    + (jsonb_array_length(COALESCE(payload->'music',   '[]'::jsonb)) > 0)::int
    + (jsonb_array_length(COALESCE(payload->'species', '[]'::jsonb)) > 0)::int
    + (jsonb_array_length(COALESCE(payload->'art',     '[]'::jsonb)) > 0)::int
    + (jsonb_array_length(COALESCE(payload->'books',   '[]'::jsonb)) > 0)::int
    + (jsonb_array_length(COALESCE(payload#>'{science,papers}', '[]'::jsonb)) > 0)::int
    + (jsonb_array_length(COALESCE(payload#>'{tv,shows}',  '[]'::jsonb))
     + jsonb_array_length(COALESCE(payload#>'{tv,people}', '[]'::jsonb)) > 0)::int
    + (COALESCE(jsonb_typeof(payload#>'{nasa,featured}'), 'null') = 'object')::int
    ) AS sections,
    -- Sin `slots` (filas muy viejas) no se puede saber desde SQL: se asume que hay exactos.
    (
      payload->'slots' IS NULL
      OR jsonb_path_exists(payload, '$.slots.*.status ? (@ == "exact")')
    ) AS has_exact
  FROM dossiers
),
flags AS (
  SELECT
    *,
    (
      lower(btrim(slug)) IN (
        'apellidos', 'api', 'sitemap.xml', 'robots.txt',
        'auth', 'wordpress', 'whitepaper', 'tokenomics', 'privacy', 'how-to-buy',
        'docs', 'about', 'contract', 'contact', 'contact-us', 'buy', 'create',
        'launch', 'app', 'new', 'launchpad', 'asd', 'ca'
      )
      OR tokens && ARRAY[
        'hitler', 'nazi', 'nazis', 'porno', 'pornografia', 'puta', 'puto',
        'pelotudo', 'boludo', 'forro', 'concha', 'pija', 'verga', 'culo',
        'mierda', 'fuck', 'shit', 'bitch', 'cunt'
      ]
    ) AS is_blocklisted,
    (
      char_length(slug) NOT BETWEEN 2 AND 30
      OR cardinality(tokens) > 3
      OR slug ~ '(^-|-$|--)'
      OR slug ~ '[[:space:]0-9/.,;:_''"!?@#$%&*+=()<>|~]'
      OR slug <> lower(slug)
      OR tokens <@ ARRAY['de','del','la','las','los','di','da','van','von','y']
      OR EXISTS (
        SELECT 1 FROM unnest(tokens) AS t
        WHERE t ~ '(.)\1\1' OR (t ~ '^[a-zñ]{5,}$' AND t !~ '[aeiouy]')
      )
    ) AS is_bad_shape
  FROM base
)
SELECT
  slug, display_name, total_hits, sections, views, updated_at, expires_at,
  concat_ws(', ',
    CASE WHEN is_blocklisted        THEN 'blocklist' END,
    CASE WHEN is_bad_shape          THEN 'forma_invalida' END,
    CASE WHEN total_hits <= 0       THEN 'sin_resultados' END,
    CASE WHEN expires_at <= now()   THEN 'vencido' END,
    CASE WHEN sections < 2          THEN 'baja_densidad' END,
    CASE WHEN NOT has_exact         THEN 'solo_fallback' END
  ) AS motivos
FROM flags
WHERE is_blocklisted
   OR is_bad_shape
   OR total_hits <= 0
   OR expires_at <= now()
   OR sections < 2
   OR NOT has_exact
ORDER BY is_blocklisted DESC, is_bad_shape DESC, slug;
