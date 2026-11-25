import React from "react";

export function AlignLogoMark({ className = "h-7 w-7" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={className}
      role="img"
      aria-label="AlignAI mark"
    >
      <rect
        x="3"
        y="5"
        width="16"
        height="8"
        rx="3"
        fill="currentColor"
        opacity="0.9"
      />
      <rect
        x="13"
        y="19"
        width="16"
        height="8"
        rx="3"
        fill="currentColor"
        opacity="0.9"
      />
      <path
        d="M8 16 H24"
        stroke="#ea580c"
        strokeWidth="2.75"
        strokeLinecap="round"
      />
      <circle cx="24" cy="16" r="2.5" fill="#ea580c" />
    </svg>
  );
}

export function InkUnderline() {
  return (
    <svg
      viewBox="0 0 180 16"
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute -bottom-2 left-[-2%] w-[104%] h-3.5 overflow-visible"
    >
      <path
        d="M3 11 C 42 4, 96 13, 142 7 S 171 6, 177 9"
        pathLength={1}
        fill="none"
        stroke="#ea580c"
        strokeWidth="3.2"
        strokeLinecap="round"
        className="ats-ink-draw"
      />
    </svg>
  );
}

export function RotatingStampSeal({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none select-none rounded-full bg-zinc-50/95 dark:bg-zinc-900/95 border border-zinc-200 dark:border-zinc-800 p-2 shadow-sm ${className}`}
    >
      <svg
        viewBox="0 0 160 160"
        focusable="false"
        className="h-24 w-24 text-zinc-800 dark:text-zinc-200"
      >
        <defs>
          <path
            id="ats-stamp-ring"
            d="M80,80 m-58,0 a58,58 0 1,1 116,0 a58,58 0 1,1 -116,0"
          />
        </defs>
        <g className="ats-seal-spin">
          <text
            fontSize="11.5"
            fontWeight="600"
            letterSpacing="2.1"
            fill="currentColor"
          >
            <textPath
              href="#ats-stamp-ring"
              textLength="364"
              lengthAdjust="spacing"
            >
              DECIDE * FIT * ADAPT * ALIGNAI *
            </textPath>
          </text>
        </g>
        <circle
          cx="80"
          cy="80"
          r="22"
          fill="none"
          stroke="#ea580c"
          strokeWidth="1.75"
        />
        <path
          d="M73 80 L78 85 L88 75"
          fill="none"
          stroke="#ea580c"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}

export function SteppedSectionEdge({
  fillClassName = "fill-zinc-100 dark:fill-zinc-900/70",
}: {
  fillClassName?: string;
}) {
  return (
    <svg
      viewBox="0 0 1200 36"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className="block w-full h-7 sm:h-9 pointer-events-none"
    >
      <path
        d="M0 36 V18 H340 C370 18, 380 4, 410 4 H820 C850 4, 860 22, 890 22 H1200 V36 Z"
        className={fillClassName}
      />
    </svg>
  );
}

export function BentoHatchPattern({ id }: { id: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.06] dark:opacity-[0.09] text-zinc-900 dark:text-zinc-100"
    >
      <defs>
        <pattern
          id={id}
          width="10"
          height="10"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(35)"
        >
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="10"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

export function BentoRuledTimePattern({ id }: { id: string }) {
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className="pointer-events-none absolute inset-0 h-full w-full opacity-[0.12] text-zinc-400"
    >
      <defs>
        <pattern
          id={id}
          width="48"
          height="24"
          patternUnits="userSpaceOnUse"
        >
          <line
            x1="0"
            y1="23"
            x2="48"
            y2="23"
            stroke="currentColor"
            strokeWidth="1"
          />
          <line
            x1="0"
            y1="17"
            x2="0"
            y2="23"
            stroke="currentColor"
            strokeWidth="1.25"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${id})`} />
    </svg>
  );
}

export function DeadlineCurveGraphic() {
  return (
    <svg
      viewBox="0 0 360 120"
      role="img"
      aria-label="Urgency curve rising before assignment cutoff"
      className="w-full h-28 overflow-visible"
    >
      <line
        x1="16"
        y1="102"
        x2="344"
        y2="102"
        stroke="currentColor"
        strokeOpacity="0.2"
        strokeWidth="1.5"
      />
      <line
        x1="284"
        y1="16"
        x2="284"
        y2="102"
        stroke="#ea580c"
        strokeDasharray="4 4"
        strokeWidth="1.5"
      />
      <path
        d="M16 96 C 110 94, 178 82, 224 54 S 266 22, 284 18"
        pathLength={1}
        fill="none"
        stroke="#ea580c"
        strokeWidth="2.75"
        strokeLinecap="round"
        className="ats-scroll-draw"
      />
      <circle cx="224" cy="54" r="4.5" fill="currentColor" />
      <circle cx="284" cy="18" r="5" fill="#ea580c" />
      <text
        x="166"
        y="44"
        fontSize="11"
        fontFamily="var(--font-geist-mono)"
        fill="currentColor"
      >
        Optimal Slot
      </text>
      <text
        x="292"
        y="24"
        fontSize="11"
        fontWeight="600"
        fontFamily="var(--font-geist-mono)"
        fill="#ea580c"
      >
        21:00 Cutoff
      </text>
    </svg>
  );
}

export function TechStackLogos() {
  return (
    <div className="flex flex-wrap items-center justify-center sm:justify-between gap-8 sm:gap-10 text-zinc-500 dark:text-zinc-400">
      <svg
        viewBox="0 0 96 24"
        className="h-5 w-auto"
        role="img"
        aria-label="Next.js"
      >
        <circle
          cx="12"
          cy="12"
          r="10"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path
          d="M8.5 16V8L16.5 18"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <path
          d="M15.5 8V13"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        />
        <text
          x="29"
          y="16.5"
          fontSize="13.5"
          fontWeight="600"
          letterSpacing="-0.3"
          fill="currentColor"
        >
          Next.js
        </text>
      </svg>

      <svg
        viewBox="0 0 88 24"
        className="h-5 w-auto"
        role="img"
        aria-label="NeonDB"
      >
        <rect
          x="2"
          y="3"
          width="18"
          height="18"
          rx="4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <path
          d="M7 16V8L15 15V8"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="27"
          y="16.5"
          fontSize="13.5"
          fontWeight="600"
          letterSpacing="-0.2"
          fill="currentColor"
        >
          NeonDB
        </text>
      </svg>

      <svg
        viewBox="0 0 142 24"
        className="h-5 w-auto"
        role="img"
        aria-label="Amazon Bedrock"
      >
        <polygon
          points="11,2 20,7 20,17 11,22 2,17 2,7"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M11 2V22 M2 7L20 17 M20 7L2 17"
          stroke="currentColor"
          strokeWidth="1.2"
          strokeOpacity="0.65"
        />
        <text
          x="28"
          y="16.5"
          fontSize="13.5"
          fontWeight="600"
          letterSpacing="-0.2"
          fill="currentColor"
        >
          Amazon Bedrock
        </text>
      </svg>

      <svg
        viewBox="0 0 108 24"
        className="h-5 w-auto"
        role="img"
        aria-label="Drizzle ORM"
      >
        <line
          x1="6"
          y1="18"
          x2="10"
          y2="6"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="12"
          y1="19"
          x2="16"
          y2="7"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <line
          x1="18"
          y1="16"
          x2="21"
          y2="8"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <text
          x="29"
          y="16.5"
          fontSize="13.5"
          fontWeight="600"
          letterSpacing="-0.2"
          fill="currentColor"
        >
          Drizzle ORM
        </text>
      </svg>

      <svg
        viewBox="0 0 110 24"
        className="h-5 w-auto"
        role="img"
        aria-label="TypeScript"
      >
        <rect
          x="2"
          y="3"
          width="18"
          height="18"
          rx="3"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
        />
        <text
          x="5.5"
          y="16"
          fontSize="9.5"
          fontWeight="700"
          fill="currentColor"
        >
          TS
        </text>
        <text
          x="27"
          y="16.5"
          fontSize="13.5"
          fontWeight="600"
          letterSpacing="-0.2"
          fill="currentColor"
        >
          TypeScript
        </text>
      </svg>
    </div>
  );
}
