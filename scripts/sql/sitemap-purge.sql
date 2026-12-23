-- PURGA OPCIONAL (DESTRUCTIVA). Correr antes `sitemap-audit.sql`.
-- Termina en ROLLBACK a propósito: revisar las filas devueltas y recién entonces
-- cambiar ROLLBACK por COMMIT. Ejecutar el bloque completo de una sola vez.
--
-- Solo toca la blocklist técnica. Los apellidos reales con poca densidad no se purgan:
-- ya llevan noindex y borrarlos solo obligaría a consultar las APIs otra vez.
-- Si alguien vuelve a visitar una de estas URLs, la fila se recrea (siempre con noindex).

-- Opción A: DELETE definitivo.
BEGIN;

DELETE FROM dossiers
WHERE lower(btrim(slug)) IN (
  'auth', 'wordpress', 'whitepaper', 'tokenomics', 'privacy', 'how-to-buy',
  'docs', 'about', 'contract', 'contact', 'contact-us', 'buy', 'create',
  'launch', 'app', 'new', 'launchpad', 'asd', 'ca'
)
RETURNING slug, display_name, total_hits, views;

ROLLBACK; -- cambiar por COMMIT para aplicar

-- Opción B (reemplaza a la A): vencer el caché sin borrar la fila.
-- BEGIN;
--
-- UPDATE dossiers
-- SET expires_at = now()
-- WHERE expires_at > now()
--   AND lower(btrim(slug)) IN (
--     'auth', 'wordpress', 'whitepaper', 'tokenomics', 'privacy', 'how-to-buy',
--     'docs', 'about', 'contract', 'contact', 'contact-us', 'buy', 'create',
--     'launch', 'app', 'new', 'launchpad', 'asd', 'ca'
--   )
-- RETURNING slug, display_name, expires_at;
--
-- ROLLBACK; -- cambiar por COMMIT para aplicar
