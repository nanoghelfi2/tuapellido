import { ImageResponse } from "next/og";

export const alt = "tuapellido.fun — Descubrí dónde aparece tu apellido en el universo";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "630px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0B0C0F",
          color: "#FFFFFF",
          padding: "56px 64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", fontSize: "34px", fontWeight: 800 }}>
            <span style={{ color: "#FFFFFF" }}>tuapellido</span>
            <span style={{ color: "#A5B4FC" }}>.fun</span>
          </div>
          <div
            style={{
              display: "flex",
              padding: "8px 18px",
              borderRadius: "9999px",
              backgroundColor: "#15171C",
              border: "1px solid #27272A",
              color: "#A5B4FC",
              fontSize: "20px",
              fontWeight: 600,
            }}
          >
            Archivo abierto de apellidos
          </div>
        </div>

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            backgroundColor: "#15171C",
            border: "1px solid #27272A",
            borderRadius: "28px",
            padding: "40px 44px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "70px",
              fontWeight: 800,
              lineHeight: 1.05,
              color: "#FFFFFF",
            }}
          >
            Descubrí dónde aparece tu apellido en el universo
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "28px",
              lineHeight: 1.35,
              color: "#E2E8F0",
            }}
          >
            Lugares, personas, libros, arte, ciencia, TV, música y asteroides.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            fontSize: "22px",
            color: "#CBD5E1",
          }}
        >
          Expediente Curioso de Apellidos · Datos abiertos globales
        </div>
      </div>
    ),
    { ...size }
  );
}
