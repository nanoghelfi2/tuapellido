import { Analytics } from "@vercel/analytics/next";
import type { Metadata } from "next";
import { fontVariables } from "@/styles/fonts";
import "@/styles/globals.css";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL ?? "https://tuapellido.fun";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "tuapellido.fun — Expediente Curioso de Apellidos",
  description:
    "Descubrí lugares, asteroides, personas, libros, papers, obras de arte y música que llevan tu apellido.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es" className={`${fontVariables} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-canvas text-text-primary font-sans">
        {children}
        <Analytics />
      </body>
    </html>
  );
}
