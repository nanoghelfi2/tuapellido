import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { getSiteUrl, SITE_NAME } from "@/lib/rules/seo";
import { fontVariables } from "@/styles/fonts";
import "@/styles/globals.css";

const SITE_URL = getSiteUrl();
const DEFAULT_TITLE = "tuapellido.fun — Expediente Curioso de Apellidos";
const DEFAULT_DESCRIPTION =
  "Descubrí lugares, asteroides, personas, libros, papers, obras de arte, TV y música que llevan tu apellido en fuentes abiertas globales.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: DEFAULT_TITLE,
    template: `%s | ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: "es_AR",
    alternateLocale: ["es_ES", "es_MX"],
    type: "website",
    images: [
      {
        url: "/opengraph-image",
        width: 1200,
        height: 630,
        alt: "tuapellido.fun — Expediente Curioso de Apellidos",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: DEFAULT_TITLE,
    description: DEFAULT_DESCRIPTION,
    images: ["/opengraph-image"],
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${fontVariables} h-full antialiased`}>
      <body className="hero-ambient min-h-full flex flex-col bg-canvas text-text-primary font-sans">
        {children}
        <SiteFooter />
        <Analytics />
      </body>
    </html>
  );
}
