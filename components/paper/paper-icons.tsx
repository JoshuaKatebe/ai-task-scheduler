import React from "react";

/* ============================================================
   Shared SVG Definitions — Mounted once in AppShell
   Hidden via width="0" height="0" (never display:none)
   ============================================================ */
export function PaperSvgDefs() {
  return (
    <svg
      width="0"
      height="0"
      aria-hidden="true"
      focusable="false"
      style={{ position: "absolute" }}
    >
      <defs>
        <filter
          id="paper-wobble"
          x="-6%"
          y="-6%"
          width="112%"
          height="112%"
        >
          <feTurbulence
            type="fractalNoise"
            baseFrequency="0.025"
            numOctaves="2"
            seed="7"
            result="noise"
          />
          <feDisplacementMap
            in="SourceGraphic"
            in2="noise"
            scale="1.8"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>

        <pattern
          id="paper-hatch-ink"
          width="7"
          height="7"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(42)"
        >
          <rect width="7" height="7" fill="#F3EBD6" />
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="7"
            stroke="#1E2B4A"
            strokeWidth="1.6"
            strokeOpacity="0.72"
          />
        </pattern>

        <pattern
          id="paper-hatch-pen"
          width="6"
          height="6"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(-42)"
        >
          <rect width="6" height="6" fill="#C23B4A" fillOpacity="0.16" />
          <line
            x1="0"
            y1="0"
            x2="0"
            y2="6"
            stroke="#C23B4A"
            strokeWidth="1.5"
            strokeOpacity="0.85"
          />
        </pattern>
      </defs>
    </svg>
  );
}

/* ============================================================
   Consistent Misregistered-Print Hand-Drawn Workspace Icons
   1.75px stroke, round caps/joins, 1.5px offset accent fill
   ============================================================ */
interface IconProps {
  className?: string;
  accent?: string;
}

export function BinderCalendarIcon({
  className = "h-5 w-5",
  accent = "#FFE680",
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`paper-icon ${className}`}
    >
      <rect
        x="4.5"
        y="6.5"
        width="16"
        height="14"
        rx="1.5"
        fill={accent}
        opacity="0.85"
      />
      <g
        className="icon-line"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3.5 6.5 C3.5 5.6 4.2 5 5 5 H18.5 C19.4 5 20 5.6 20 6.5 V18.5 C20 19.4 19.3 20 18.5 20 H5 C4.2 20 3.5 19.4 3.5 18.5 Z" />
        <path d="M7.5 3 V6.5 M16 3 V6.5 M3.5 10 H20" />
        <path d="M7.5 14 H11.5 M7.5 17 H15" />
      </g>
    </svg>
  );
}

export function ChecklistCardIcon({
  className = "h-5 w-5",
  accent = "#BDEBCB",
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`paper-icon ${className}`}
    >
      <rect
        x="5"
        y="5.5"
        width="15.5"
        height="15.5"
        rx="1.5"
        fill={accent}
        opacity="0.85"
      />
      <g
        className="icon-line"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <rect x="3.5" y="4" width="16" height="16" rx="1.5" />
        <path d="M7 9.5 L8.8 11.3 L12 7.8" />
        <path d="M13.5 9.5 H16.5 M7 15 H16.5" />
      </g>
    </svg>
  );
}

export function RoutineClockIcon({
  className = "h-5 w-5",
  accent = "#BFE0FA",
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`paper-icon ${className}`}
    >
      <circle cx="13" cy="13" r="8" fill={accent} opacity="0.85" />
      <g
        className="icon-line"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <circle cx="11.5" cy="11.5" r="8" />
        <path d="M11.5 7 V11.5 L14.8 13.4" />
        <path d="M9 2 H14" />
      </g>
    </svg>
  );
}

export function LedgerChartIcon({
  className = "h-5 w-5",
  accent = "#FFC2CF",
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`paper-icon ${className}`}
    >
      <rect x="6" y="13" width="3.5" height="7" fill={accent} opacity="0.9" />
      <rect x="11.5" y="9" width="3.5" height="11" fill={accent} opacity="0.9" />
      <rect x="17" y="6" width="3.5" height="14" fill={accent} opacity="0.9" />
      <g
        className="icon-line"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M3.5 20 H20.5" />
        <rect x="5" y="12" width="3.5" height="8" />
        <rect x="10.5" y="8" width="3.5" height="12" />
        <rect x="16" y="4.5" width="3.5" height="15.5" />
      </g>
    </svg>
  );
}

export function QuillSparkIcon({
  className = "h-4 w-4",
  accent = "#FFE680",
}: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`paper-icon ${className}`}
    >
      <path
        d="M13 3.5 L15 9.5 L21 11.5 L15 13.5 L13 19.5 L11 13.5 L5 11.5 L11 9.5 Z"
        fill={accent}
        opacity="0.9"
      />
      <path
        className="icon-line"
        d="M11.5 2.5 L13.4 8.5 L19.5 10.5 L13.4 12.5 L11.5 18.5 L9.6 12.5 L3.5 10.5 L9.6 8.5 Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DeskBellIcon({
  className = "h-5 w-5",
  accent = "#FFE680",
  active = false,
}: IconProps & { active?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={`paper-icon ${className}`}
    >
      <path
        d="M7.5 17.5 C7.5 11.5 9.5 8 13.2 8 C16.8 8 18.8 11.5 18.8 17.5 Z"
        fill={active ? "#FFC2CF" : accent}
        opacity="0.85"
      />
      <g
        className="icon-line"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M6 16.5 C6 11 8 7 12 7 C16 7 18 11 18 16.5 L19.5 18 H4.5 Z" />
        <path d="M10 18 C10 19.5 11 20.5 12 20.5 C13 20.5 14 19.5 14 18" />
        <path d="M12 4.5 V6.8" />
        {active && (
          <>
            <path d="M3.5 9.5 C4.2 8 5.2 6.8 6.4 6" stroke="#C23B4A" />
            <path d="M20.5 9.5 C19.8 8 18.8 6.8 17.6 6" stroke="#C23B4A" />
          </>
        )}
      </g>
    </svg>
  );
}

export function HandCheckmark({
  checked,
  className = "h-5 w-5",
}: {
  checked: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={className}
    >
      <rect
        x="3.5"
        y="3.5"
        width="17"
        height="17"
        rx="2"
        fill={checked ? "#BDEBCB" : "#FBF6E9"}
        stroke="#1E2B4A"
        strokeWidth="1.75"
      />
      {checked && (
        <path
          d="M6.8 12.6 L10.6 16.2 L18.2 7.2"
          pathLength={1}
          fill="none"
          stroke="#2F6F4E"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="paper-check-draw"
        />
      )}
    </svg>
  );
}

/* ============================================================
   Expressive Empty State Spot Illustration (Open Exercise Book)
   ============================================================ */
export function EmptyNotebookIllustration({
  label = "Open study notebook waiting for tasks",
}: {
  label?: string;
}) {
  return (
    <svg
      viewBox="0 0 180 112"
      role="img"
      aria-label={label}
      className="mx-auto h-28 w-44 overflow-visible"
    >
      {/* Desk shadow */}
      <ellipse cx="90" cy="98" rx="68" ry="8" fill="#1E2B4A" opacity="0.1" />
      {/* Open notebook pages */}
      <path
        d="M24 28 C48 22, 72 24, 90 32 C108 24, 132 22, 156 28 L152 88 C130 82, 108 84, 90 92 C72 84, 50 82, 28 88 Z"
        fill="#FBF6E9"
        stroke="#1E2B4A"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      {/* Center binding crease */}
      <path
        d="M90 32 V92"
        stroke="#1E2B4A"
        strokeWidth="1.5"
        strokeDasharray="3 3"
      />
      {/* Blue notebook rules */}
      <path
        d="M38 44 H78 M38 55 H78 M38 66 H74 M102 44 H142 M102 55 H138 M102 66 H132"
        stroke="#BFD6E4"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      {/* Red margin tick */}
      <path
        d="M44 30 V82"
        stroke="#E4868A"
        strokeWidth="1.2"
        strokeOpacity="0.8"
      />
      {/* Little yellow sticky tab */}
      <path
        d="M142 32 L162 30 L160 44 L141 45 Z"
        fill="#FFE680"
        stroke="#1E2B4A"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      {/* Fountain pen resting diagonally */}
      <g transform="translate(116 62) rotate(-28)">
        <rect
          x="-24"
          y="-4"
          width="42"
          height="8"
          rx="3"
          fill="#1E2B4A"
        />
        <polygon points="18,-4 28,0 18,4" fill="#C8A87C" stroke="#1E2B4A" strokeWidth="1.2" />
        <line x1="22" y1="0" x2="28" y2="0" stroke="#1E2B4A" strokeWidth="1" />
        <rect x="-12" y="-4" width="4" height="8" fill="#C23B4A" />
      </g>
    </svg>
  );
}
