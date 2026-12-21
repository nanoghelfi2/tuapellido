export interface JsonLdProps {
  data: Record<string, unknown> | Array<Record<string, unknown>>;
}

/**
 * Serializa datos estructurados Schema.org de forma segura escapando '<'
 * para prevenir inyección dentro de etiquetas <script>.
 */
export function serializeJsonLd(
  data: Record<string, unknown> | Array<Record<string, unknown>>
): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export function JsonLd({ data }: JsonLdProps) {
  return (
    <script
      type="application/ld+json"
      // biome-ignore lint/security/noDangerouslySetInnerHtml: serialización segura con escape de '<'
      dangerouslySetInnerHTML={{ __html: serializeJsonLd(data) }}
    />
  );
}
