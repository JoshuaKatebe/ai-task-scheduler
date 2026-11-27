"use client";

import React, { useEffect, useId, useMemo } from "react";
import { createPortal } from "react-dom";

/* ============================================================
   Seeded PRNG for deterministic, hydration-safe wobbly paths
   ============================================================ */
function seededRng(seed: number) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function generateTornPath(seed: number, segments = 36, height = 14): string {
  const r = seededRng(seed);
  const w = 1200;
  const step = w / segments;
  let d = `M0,${height}`;
  for (let i = 0; i <= segments; i++) {
    const x = (i * step).toFixed(1);
    const y = (2 + r() * (height - 4)).toFixed(1);
    d += ` L${x},${y}`;
  }
  d += ` L${w},${height} Z`;
  return d;
}

/* ============================================================
   Tactile Button Class Presets
   ============================================================ */
export const primaryBtn =
  "inline-flex items-center justify-center gap-2 bg-ink px-4 py-2 font-display text-sm text-paper shadow-sticky transition-all duration-150 hover:-translate-y-0.5 hover:bg-pen active:translate-y-0.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen focus-visible:ring-offset-2 focus-visible:ring-offset-paper";

export const paperBtn =
  "inline-flex items-center justify-center gap-2 bg-paper border border-ink/25 px-4 py-2 font-display text-sm text-ink shadow-sheet transition-all duration-150 hover:-translate-y-0.5 hover:bg-paper-deep hover:border-ink/40 active:translate-y-0.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen focus-visible:ring-offset-2 focus-visible:ring-offset-paper";

export const penBtn =
  "inline-flex items-center justify-center gap-2 bg-pen px-4 py-2 font-display text-sm text-paper shadow-sticky transition-all duration-150 hover:-translate-y-0.5 hover:bg-ink active:translate-y-0.5 cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ink focus-visible:ring-offset-2 focus-visible:ring-offset-paper";

export const paperInput =
  "w-full bg-paper border border-ink/25 px-3 py-2 text-sm text-ink placeholder:text-ink-soft/60 shadow-[inset_0_1px_2px_rgba(30,43,74,0.06)] focus:border-pen focus:outline-none focus:ring-2 focus:ring-pen/20 transition-colors";

/* ============================================================
   StickyNote — Post-it with translucent tape & curled corner
   ============================================================ */
export type StickyTone = "butter" | "rose" | "mint" | "sky";

const STICKY_TONES: Record<StickyTone, string> = {
  butter: "bg-sticky-butter border-[#E6C955]/70",
  rose: "bg-sticky-rose border-[#E39BAC]/70",
  mint: "bg-sticky-mint border-[#93CFA7]/70",
  sky: "bg-sticky-sky border-[#96C2E5]/70",
};

export function StickyNote({
  tone = "butter",
  tilt = -1,
  tape = true,
  interactive = true,
  className = "",
  children,
}: {
  tone?: StickyTone;
  tilt?: number;
  tape?: boolean;
  interactive?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={{ "--tilt": `${tilt}deg` } as React.CSSProperties}
      className={`relative border ${STICKY_TONES[tone]} text-ink shadow-sticky grain [transform:rotate(var(--tilt))] ${
        interactive
          ? "transition-transform duration-200 hover:rotate-0 hover:-translate-y-1"
          : ""
      } ${className}`}
    >
      {tape && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 h-5 w-16 bg-paper/75 border border-ink/10 backdrop-blur-[1px] shadow-[0_1px_2px_rgba(60,45,20,0.12)] -rotate-1 z-10"
        />
      )}
      <div className="relative z-[1] min-w-0">{children}</div>
      {/* Curled bottom-right corner fold */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 right-0 h-4 w-4 bg-[linear-gradient(135deg,transparent_50%,rgba(30,43,74,0.14)_50%)]"
      />
    </div>
  );
}

/* ============================================================
   NotebookPage — School exercise book sheet with rules & margin
   ============================================================ */
export function NotebookPage({
  ruled = true,
  margin = true,
  holes = true,
  className = "",
  children,
}: {
  ruled?: boolean;
  margin?: boolean;
  holes?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      className={`relative bg-paper border border-ink/15 shadow-sheet grain ${
        ruled ? "ruled" : ""
      } ${margin ? "margin-line pl-[4.5rem] sm:pl-24 pr-4 sm:pr-8" : "px-5 sm:px-8"} py-6 sm:py-8 ${className}`}
    >
      {holes && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-3 sm:left-4 top-10 bottom-10 flex flex-col justify-between py-2 z-[2]"
        >
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="h-3.5 w-3.5 rounded-full bg-desk border border-ink/20 shadow-[inset_0_1px_2px_rgba(60,45,20,0.28)]"
            />
          ))}
        </div>
      )}
      <div className="relative z-[2] min-w-0 max-w-full">{children}</div>
    </section>
  );
}

/* ============================================================
   Slip — Library checkout card with dashed ink border
   ============================================================ */
export function Slip({
  tilt = 0,
  tape = false,
  className = "",
  children,
}: {
  tilt?: number;
  tape?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      style={tilt !== 0 ? ({ transform: `rotate(${tilt}deg)` } as React.CSSProperties) : undefined}
      className={`relative bg-paper border-2 border-dashed border-ink/35 shadow-sheet grain p-5 ${className}`}
    >
      {tape && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-2.5 left-1/2 -translate-x-1/2 h-5 w-16 bg-paper-deep/85 border border-ink/15 backdrop-blur-[1px] rotate-1 z-10"
        />
      )}
      <div className="relative z-[1] min-w-0 max-w-full">{children}</div>
    </div>
  );
}

/* ============================================================
   StampBadge — Rubber stamp / archival ledger seal
   ============================================================ */
export type StampTone = "pen" | "ink" | "green" | "kraft";

const STAMP_TONES: Record<StampTone, string> = {
  pen: "border-pen/55 text-pen bg-pen/[0.06]",
  ink: "border-ink/50 text-ink bg-ink/[0.05]",
  green: "border-ledger-green/55 text-ledger-green bg-sticky-mint/45",
  kraft: "border-[#8A6A3E]/55 text-[#694E29] bg-kraft/25",
};

export function StampBadge({
  tone = "pen",
  tilt = -1.5,
  className = "",
  children,
}: {
  tone?: StampTone;
  tilt?: number;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <span
      style={{ transform: `rotate(${tilt}deg)` }}
      className={`inline-flex items-center gap-1 border-2 px-2 py-0.5 font-mono text-[11px] font-semibold uppercase tracking-wider leading-none select-none ${STAMP_TONES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/* ============================================================
   TornEdge — Seeded jagged paper tear divider
   ============================================================ */
export function TornEdge({
  seedKey = "desk",
  fillClassName = "fill-paper",
  flip = false,
  className = "",
}: {
  seedKey?: string;
  fillClassName?: string;
  flip?: boolean;
  className?: string;
}) {
  const path = useMemo(
    () => generateTornPath(hashSeed(seedKey), 42, 14),
    [seedKey]
  );

  return (
    <svg
      viewBox="0 0 1200 14"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={`block w-full h-3 pointer-events-none select-none ${
        flip ? "rotate-180" : ""
      } ${className}`}
    >
      <path d={path} className={fillClassName} />
    </svg>
  );
}

/* ============================================================
   ScribbleUnderline — Animated hand-drawn red pen emphasis
   ============================================================ */
export function ScribbleUnderline({
  seedKey = "underline",
  className = "",
}: {
  seedKey?: string;
  className?: string;
}) {
  const d = useMemo(() => {
    const r = seededRng(hashSeed(seedKey));
    const y1 = (7 + (r() - 0.5) * 3).toFixed(1);
    const y2 = (5 + (r() - 0.5) * 3).toFixed(1);
    const y3 = (8 + (r() - 0.5) * 3).toFixed(1);
    const y4 = (6 + (r() - 0.5) * 2).toFixed(1);
    return `M2 ${y1} C 36 ${y2}, 84 ${y3}, 130 ${y2} S 164 ${y4}, 178 ${y1}`;
  }, [seedKey]);

  return (
    <svg
      viewBox="0 0 180 14"
      aria-hidden="true"
      focusable="false"
      className={`pointer-events-none absolute -bottom-1.5 left-[-2%] w-[104%] h-3 overflow-visible ${className}`}
    >
      <path
        d={d}
        pathLength={1}
        fill="none"
        stroke="var(--color-pen)"
        strokeWidth="2.8"
        strokeLinecap="round"
        className="ats-ink-draw"
      />
    </svg>
  );
}

/* ============================================================
   PaperModal — Portaled to document.body so CSS transforms
   on cards/slips never trap the dialog
   ============================================================ */
export function PaperModal({
  open,
  onClose,
  titleId,
  maxWidth = "max-w-lg",
  children,
}: {
  open: boolean;
  onClose: () => void;
  titleId: string;
  maxWidth?: string;
  children: React.ReactNode;
}) {
  const fallbackId = useId();

  useEffect(() => {
    if (!open) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open || typeof document === "undefined") return null;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-[2px] px-4 py-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId || fallbackId}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative w-full ${maxWidth} bg-paper border-2 border-ink/30 shadow-sticky grain p-6 text-ink`}
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-3 left-1/2 -translate-x-1/2 h-6 w-20 bg-paper-deep/85 border border-ink/15 backdrop-blur-[1px] -rotate-1"
        />
        <div className="relative z-[1]">{children}</div>
      </div>
    </div>,
    document.body
  );
}
