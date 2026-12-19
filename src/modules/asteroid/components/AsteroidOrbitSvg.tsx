"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Pause, Play } from "@/components/icons";
import type { NasaAsteroid } from "@/types/dossier";

const SCALE = 48; // 1 UA = 48 unidades en el SVG (Júpiter 5.2 UA = 249.6)

function getOrbitGeometry(a: number, e: number) {
  const clampedA = Math.min(5.2, Math.max(0.5, a));
  const clampedE = Math.min(0.92, Math.max(0, e));
  const rx = clampedA * SCALE;
  const ry = clampedA * Math.sqrt(Math.max(0.01, 1 - clampedE * clampedE)) * SCALE;
  const c = clampedA * clampedE * SCALE;
  return { cx: -c, cy: 0, rx, ry };
}

function solveKepler(M: number, e: number): number {
  let E = M;
  for (let i = 0; i < 4; i++) {
    E = E - (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  }
  return E;
}

// Estrellas determinísticas para evitar mismatch de hidratación SSR/CSR
const STARS = Array.from({ length: 70 }, (_, i) => {
  const seed = (i + 1) * 9301 + 49297;
  const x = ((seed * 17) % 560) - 280;
  const y = ((seed * 31) % 560) - 280;
  const r = (((seed * 13) % 10) / 10 + 0.35).toFixed(2);
  const opacity = ((((seed * 7) % 50) + 18) / 100).toFixed(2);
  return { id: i, x, y, r, opacity };
});

export interface AsteroidOrbitSvgProps {
  asteroid: NasaAsteroid;
}

export function AsteroidOrbitSvg({ asteroid }: AsteroidOrbitSvgProps) {
  const uid = useId().replace(/:/g, "");
  const [paused, setPaused] = useState(false);
  const [speed, setSpeed] = useState<1 | 5>(1);
  const [simYears, setSimYears] = useState("0.0");

  const earthRef = useRef<SVGGElement | null>(null);
  const marsRef = useRef<SVGGElement | null>(null);
  const jupiterRef = useRef<SVGGElement | null>(null);
  const asteroidRef = useRef<SVGGElement | null>(null);
  const trailRef = useRef<SVGPolylineElement | null>(null);

  const pausedRef = useRef(paused);
  const speedRef = useRef(speed);

  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);

  useEffect(() => {
    speedRef.current = speed;
  }, [speed]);

  const geometry = useMemo(
    () => getOrbitGeometry(asteroid.semiMajorAxisAu, asteroid.eccentricity),
    [asteroid.semiMajorAxisAu, asteroid.eccentricity]
  );

  const shortLabel = useMemo(
    () => asteroid.name.replace(/\s*\([^)]*\)\s*$/, "").trim() || asteroid.name,
    [asteroid.name]
  );

  const labelWidth = Math.max(76, shortLabel.length * 6.4 + 14);

  useEffect(() => {
    let rafId = 0;
    let lastTimestamp: number | null = null;
    let simTimeYears = 0;
    let lastDisplayedTenths = -1;
    const trailPoints: string[] = [];
    const safePeriod = asteroid.periodYears > 0.05 ? asteroid.periodYears : 1;
    const safeE = Math.min(0.92, Math.max(0, asteroid.eccentricity));

    const animate = (timestamp: number) => {
      if (lastTimestamp === null) lastTimestamp = timestamp;
      const dtSeconds = Math.min(0.05, (timestamp - lastTimestamp) / 1000);
      lastTimestamp = timestamp;

      if (!pausedRef.current) {
        simTimeYears += dtSeconds * 0.25 * speedRef.current;
        const tenths = Math.floor(simTimeYears * 10);
        if (tenths !== lastDisplayedTenths) {
          lastDisplayedTenths = tenths;
          setSimYears((tenths / 10).toFixed(1));
        }

        const earthAngle = -simTimeYears * (2 * Math.PI);
        const marsAngle = -simTimeYears * ((2 * Math.PI) / 1.88) + 1.2;
        const jupiterAngle = -simTimeYears * ((2 * Math.PI) / 11.86) + 2.6;

        earthRef.current?.setAttribute(
          "transform",
          `translate(${(Math.cos(earthAngle) * 48).toFixed(2)}, ${(Math.sin(earthAngle) * 48).toFixed(2)})`
        );
        marsRef.current?.setAttribute(
          "transform",
          `translate(${(Math.cos(marsAngle) * 72.96).toFixed(2)}, ${(Math.sin(marsAngle) * 72.96).toFixed(2)})`
        );
        jupiterRef.current?.setAttribute(
          "transform",
          `translate(${(Math.cos(jupiterAngle) * 249.6).toFixed(2)}, ${(Math.sin(jupiterAngle) * 249.6).toFixed(2)})`
        );

        const M = (simTimeYears / safePeriod) * 2 * Math.PI;
        const E = solveKepler(M, safeE);
        const ax = geometry.cx + geometry.rx * Math.cos(-E);
        const ay = geometry.cy + geometry.ry * Math.sin(-E);

        asteroidRef.current?.setAttribute(
          "transform",
          `translate(${ax.toFixed(2)}, ${ay.toFixed(2)})`
        );

        trailPoints.push(`${ax.toFixed(1)},${ay.toFixed(1)}`);
        if (trailPoints.length > 26) trailPoints.shift();
        trailRef.current?.setAttribute("points", trailPoints.join(" "));
      }

      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);
    return () => window.cancelAnimationFrame(rafId);
  }, [asteroid.eccentricity, asteroid.periodYears, geometry]);

  return (
    <div className="flex flex-col gap-3">
      <div className="relative overflow-hidden rounded-2xl border border-border-subtle bg-[#040711]">
        <div className="pointer-events-none absolute top-3 left-3 z-10 rounded-lg border border-border-subtle bg-canvas/80 px-2.5 py-1 text-[11px] font-medium text-text-secondary backdrop-blur-sm">
          Sistema Solar · Vista cenital
        </div>

        <div className="pointer-events-none absolute top-3 right-3 z-10 rounded-lg border border-border-subtle bg-canvas/80 px-2.5 py-1 font-mono text-[11px] text-cyan backdrop-blur-sm text-tabular">
          {simYears} años
        </div>

        <svg
          viewBox="-300 -300 600 600"
          className="block aspect-square w-full select-none"
          role="img"
          aria-label={`Diagrama animado de la órbita del asteroide ${asteroid.name} en el Sistema Solar`}
        >
          <defs>
            <radialGradient id={`sunGlow-${uid}`} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#fffbeb" stopOpacity="1" />
              <stop offset="28%" stopColor="#fde047" stopOpacity="0.95" />
              <stop offset="55%" stopColor="#f59e0b" stopOpacity="0.45" />
              <stop offset="100%" stopColor="#f59e0b" stopOpacity="0" />
            </radialGradient>

            <linearGradient
              id={`orbitGrad-${uid}`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
            >
              <stop offset="0%" stopColor="#38bdf8" />
              <stop offset="50%" stopColor="#818cf8" />
              <stop offset="100%" stopColor="#c084fc" />
            </linearGradient>
          </defs>

          <g>
            {STARS.map((s) => (
              <circle
                key={s.id}
                cx={s.x}
                cy={s.y}
                r={s.r}
                fill="#e2e8f0"
                opacity={s.opacity}
              />
            ))}
          </g>

          {/* Cinturón de asteroides */}
          <circle
            cx="0"
            cy="0"
            r="129.6"
            fill="none"
            stroke="rgba(148, 163, 184, 0.06)"
            strokeWidth="48"
          />
          <circle
            cx="0"
            cy="0"
            r="105.6"
            fill="none"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth="0.75"
            strokeDasharray="2 6"
          />
          <circle
            cx="0"
            cy="0"
            r="153.6"
            fill="none"
            stroke="rgba(148, 163, 184, 0.14)"
            strokeWidth="0.75"
            strokeDasharray="2 6"
          />
          <text
            x="0"
            y="-127"
            textAnchor="middle"
            fill="rgba(203, 213, 225, 0.55)"
            fontSize="9"
            letterSpacing="1.5"
            fontWeight="600"
          >
            CINTURÓN DE ASTEROIDES
          </text>

          {/* Órbitas de referencia */}
          <circle
            cx="0"
            cy="0"
            r="48"
            fill="none"
            stroke="rgba(56, 189, 248, 0.3)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <circle
            cx="0"
            cy="0"
            r="72.96"
            fill="none"
            stroke="rgba(249, 115, 22, 0.28)"
            strokeWidth="1"
            strokeDasharray="3 4"
          />
          <circle
            cx="0"
            cy="0"
            r="249.6"
            fill="none"
            stroke="rgba(217, 119, 6, 0.28)"
            strokeWidth="1.2"
            strokeDasharray="4 5"
          />

          <text
            x="0"
            y="60"
            textAnchor="middle"
            fill="rgba(56, 189, 248, 0.8)"
            fontSize="9"
            fontWeight="500"
          >
            Tierra
          </text>
          <text
            x="0"
            y="85"
            textAnchor="middle"
            fill="rgba(249, 115, 22, 0.8)"
            fontSize="9"
            fontWeight="500"
          >
            Marte
          </text>
          <text
            x="0"
            y="264"
            textAnchor="middle"
            fill="rgba(217, 119, 6, 0.85)"
            fontSize="10"
            fontWeight="500"
          >
            Júpiter (5.2 UA)
          </text>

          {/* Órbita real del asteroide */}
          <ellipse
            cx={geometry.cx.toFixed(2)}
            cy={geometry.cy.toFixed(2)}
            rx={geometry.rx.toFixed(2)}
            ry={geometry.ry.toFixed(2)}
            fill="rgba(56, 189, 248, 0.04)"
            stroke={`url(#orbitGrad-${uid})`}
            strokeWidth="2.4"
          />

          <polyline
            ref={trailRef}
            points=""
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeOpacity="0.55"
          />

          {/* Planetas */}
          <g ref={earthRef} transform="translate(48, 0)">
            <circle r="4.5" fill="#38bdf8" />
            <circle r="7.5" fill="#38bdf8" fillOpacity="0.22" />
          </g>
          <g ref={marsRef} transform="translate(26.4, 68)">
            <circle r="3.6" fill="#f97316" />
            <circle r="6.5" fill="#f97316" fillOpacity="0.2" />
          </g>
          <g ref={jupiterRef} transform="translate(-213.9, 128.7)">
            <circle r="7" fill="#d97706" />
            <circle r="11" fill="#d97706" fillOpacity="0.18" />
          </g>

          {/* Sol en el foco (0,0) */}
          <circle cx="0" cy="0" r="24" fill={`url(#sunGlow-${uid})`} />
          <circle cx="0" cy="0" r="7.5" fill="#fef08a" />

          {/* Asteroide */}
          <g
            ref={asteroidRef}
            transform={`translate(${(geometry.cx + geometry.rx).toFixed(2)}, 0)`}
          >
            <circle r="11" fill="#38bdf8" fillOpacity="0.22" />
            <circle
              r="4.8"
              fill="#ffffff"
              stroke="#38bdf8"
              strokeWidth="2"
            />
            <g transform="translate(10, -10)">
              <rect
                x="-4"
                y="-11"
                width={labelWidth.toFixed(0)}
                height="16"
                rx="5"
                fill="rgba(2, 6, 23, 0.88)"
                stroke="rgba(56, 189, 248, 0.55)"
                strokeWidth="0.8"
              />
              <text x="2" y="0" fill="#7dd3fc" fontSize="10" fontWeight="700">
                {shortLabel}
              </text>
            </g>
          </g>
        </svg>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setPaused((prev) => !prev)}
            aria-pressed={paused}
            className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-surface-elevated px-3 py-1.5 text-xs font-semibold text-text-primary transition hover:border-cyan/60"
          >
            {paused ? (
              <Play className="h-3.5 w-3.5" />
            ) : (
              <Pause className="h-3.5 w-3.5" />
            )}
            <span>{paused ? "Reanudar" : "Pausar"}</span>
          </button>

          <div
            role="group"
            aria-label="Velocidad de simulación"
            className="inline-flex rounded-full border border-border-subtle bg-surface-elevated p-0.5"
          >
            {([1, 5] as const).map((mult) => (
              <button
                key={mult}
                type="button"
                onClick={() => setSpeed(mult)}
                aria-pressed={speed === mult}
                className={`rounded-full px-2.5 py-1 text-xs font-semibold transition ${
                  speed === mult
                    ? "bg-cyan/20 text-cyan"
                    : "text-text-muted hover:text-text-primary"
                }`}
              >
                {mult}x
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 text-xs text-text-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-amber-300" />
            Sol
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-cyan" />
            Asteroide
          </span>
        </div>
      </div>
    </div>
  );
}
