"use client";

import {
  CheckCircle2,
  Coffee,
  FastForward,
  Loader2,
  Lock,
  SkipForward,
} from "lucide-react";
import {
  EmptyNotebookIllustration,
  QuillSparkIcon,
} from "@/components/paper/paper-icons";
import {
  primaryBtn,
  StampBadge,
  type StampTone,
} from "@/components/paper/paper-primitives";
import type { ScheduleBlock } from "@/lib/types";

interface ScheduleTimelineProps {
  blocks: ScheduleBlock[];
  busyActionId: string | null;
  onCompleteEarly: (block: ScheduleBlock) => void;
  onDelay: (block: ScheduleBlock, minutes: number) => void;
  onSkip: (block: ScheduleBlock) => void;
  onGenerate?: () => void;
  generating?: boolean;
}

function parseMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

function formatDuration(startTime: string, endTime: string): string {
  const mins = Math.max(0, parseMinutes(endTime) - parseMinutes(startTime));
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${h}h` : `${h}h ${rem}m`;
}

function getPriorityStyle(priority: ScheduleBlock["priority"]): {
  railDot: string;
  accent: string;
  stampTone: StampTone;
} {
  switch (priority) {
    case "critical":
      return {
        railDot: "bg-pen ring-sticky-rose/70",
        accent: "border-l-pen",
        stampTone: "pen",
      };
    case "high":
      return {
        railDot: "bg-[#B86A14] ring-sticky-butter/80",
        accent: "border-l-[#C88224]",
        stampTone: "kraft",
      };
    case "medium":
      return {
        railDot: "bg-ink ring-sticky-sky/80",
        accent: "border-l-ink",
        stampTone: "ink",
      };
    default:
      return {
        railDot: "bg-ledger-green ring-sticky-mint/80",
        accent: "border-l-ledger-green",
        stampTone: "green",
      };
  }
}

export function ScheduleTimeline({
  blocks,
  busyActionId,
  onCompleteEarly,
  onDelay,
  onSkip,
  onGenerate,
  generating = false,
}: ScheduleTimelineProps) {
  if (blocks.length === 0) {
    return (
      <div className="border-2 border-dashed border-ink/25 bg-paper/75 px-6 py-12 text-center">
        <EmptyNotebookIllustration label="Blank study notebook page waiting for today's schedule" />
        <h3 className="mt-3 font-display text-lg text-ink">
          This page is still blank
        </h3>
        <p className="mt-1.5 font-body text-sm text-ink-soft max-w-md mx-auto leading-relaxed">
          AlignAI will score your pending coursework by deadline urgency and
          pack focus blocks around your fixed lectures and routine.
        </p>
        {onGenerate && (
          <button
            type="button"
            disabled={generating}
            onClick={onGenerate}
            className={`mt-5 ${primaryBtn}`}
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <QuillSparkIcon className="h-4 w-4 text-paper" accent="#FFE680" />
            )}
            Generate AI schedule
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="relative">
      {blocks.map((block, index) => {
        const isBusy = busyActionId === block.id;
        const isLast = index === blocks.length - 1;
        const duration = formatDuration(block.startTime, block.endTime);

        if (block.blockType === "break") {
          return (
            <div
              key={block.id}
              className="grid grid-cols-[58px_18px_1fr] sm:grid-cols-[72px_22px_1fr] gap-2 sm:gap-3"
            >
              {/* Time Column */}
              <div className="pt-2 text-right pr-1">
                <span className="font-mono text-[11px] text-ink-soft/75 tabular-nums">
                  {block.startTime}
                </span>
              </div>

              {/* Timeline Spine */}
              <div className="relative flex flex-col items-center">
                <span className="mt-3 h-1.5 w-1.5 rounded-full bg-ink/35 shrink-0 z-10" />
                {!isLast && (
                  <span className="w-px flex-1 bg-ink/20 mt-1" />
                )}
              </div>

              {/* Break Pill Row */}
              <div className="pb-2.5 pt-0.5 min-w-0">
                <div className="flex items-center justify-between gap-2 border border-dashed border-ink/25 bg-paper-deep/60 px-3.5 py-1.5 text-xs text-ink-soft">
                  <div className="flex items-center gap-2 min-w-0">
                    <Coffee className="h-3.5 w-3.5 text-kraft shrink-0" />
                    <span className="font-hand text-base text-ink leading-none truncate">
                      {block.title}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-ink-soft/80 tabular-nums shrink-0">
                    {duration}
                  </span>
                </div>
              </div>
            </div>
          );
        }

        if (block.blockType === "fixed") {
          return (
            <div
              key={block.id}
              className="grid grid-cols-[58px_18px_1fr] sm:grid-cols-[72px_22px_1fr] gap-2 sm:gap-3"
            >
              {/* Time Column */}
              <div className="pt-3 text-right pr-1 leading-tight">
                <span className="font-mono text-xs font-semibold text-ink tabular-nums block">
                  {block.startTime}
                </span>
                <span className="font-mono text-[11px] text-ink-soft/80 tabular-nums block mt-0.5">
                  {block.endTime}
                </span>
              </div>

              {/* Timeline Spine */}
              <div className="relative flex flex-col items-center">
                <span className="mt-4 h-2.5 w-2.5 bg-kraft border border-ink/40 ring-4 ring-paper-deep shrink-0 z-10" />
                {!isLast && (
                  <span className="w-px flex-1 bg-ink/20 mt-1" />
                )}
              </div>

              {/* Fixed Anchor Card — Hatched Parchment Strip */}
              <div className="pb-3 min-w-0">
                <div className="relative overflow-hidden border border-ink/25 bg-paper-deep/85 px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-[0_1px_0_#E6DCC0]">
                  <svg
                    aria-hidden="true"
                    focusable="false"
                    className="pointer-events-none absolute left-0 top-0 bottom-0 h-full w-2"
                  >
                    <rect width="100%" height="100%" fill="url(#paper-hatch-ink)" />
                  </svg>
                  <div className="flex items-center gap-3 min-w-0 pl-1.5">
                    <div className="flex h-8 w-8 items-center justify-center bg-paper border border-ink/20 text-ink shrink-0">
                      <Lock className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-display text-sm text-ink truncate">
                        {block.title}
                      </p>
                      <p className="font-body text-xs text-ink-soft capitalize">
                        Fixed {block.category} · {duration}
                      </p>
                    </div>
                  </div>
                  <StampBadge tone="kraft" tilt={-1}>
                    Locked
                  </StampBadge>
                </div>
              </div>
            </div>
          );
        }

        const pStyle = getPriorityStyle(block.priority);
        const isCompleted = block.status === "completed";
        const isSkipped = block.status === "skipped";

        return (
          <div
            key={block.id}
            className="grid grid-cols-[58px_18px_1fr] sm:grid-cols-[72px_22px_1fr] gap-2 sm:gap-3"
          >
            {/* Time Column */}
            <div className="pt-3.5 text-right pr-1 leading-tight">
              <span className="font-mono text-xs font-bold text-ink tabular-nums block">
                {block.startTime}
              </span>
              <span className="font-mono text-[11px] text-ink-soft/80 tabular-nums block mt-0.5">
                {block.endTime}
              </span>
              <span className="font-hand text-sm text-ink-soft block mt-0.5 leading-none">
                {duration}
              </span>
            </div>

            {/* Timeline Spine */}
            <div className="relative flex flex-col items-center">
              <span
                className={`mt-4 h-2.5 w-2.5 rounded-full ring-4 shrink-0 z-10 ${
                  isCompleted
                    ? "bg-ledger-green ring-sticky-mint"
                    : isSkipped
                      ? "bg-ink-soft/40 ring-paper-deep"
                      : pStyle.railDot
                }`}
              />
              {!isLast && <span className="w-px flex-1 bg-ink/20 mt-1" />}
            </div>

            {/* Task Focus Block Card */}
            <div className="pb-4 min-w-0">
              <div
                className={`border border-ink/20 border-l-[4px] shadow-[0_2px_0_#E6DCC0] ${
                  isCompleted
                    ? "border-l-ledger-green bg-sticky-mint/25 opacity-85"
                    : isSkipped
                      ? "border-l-ink-soft/40 bg-paper-deep/55 opacity-65"
                      : `${pStyle.accent} bg-paper hover:border-ink/40`
                } p-4 transition-colors`}
              >
                <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`font-display text-[15px] leading-snug ${
                          isCompleted
                            ? "line-through decoration-pen decoration-2 text-ink-soft"
                            : "text-ink"
                        }`}
                      >
                        {block.title}
                      </h3>

                      {block.aiPriorityScore !== null && (
                        <span className="inline-flex items-center gap-1 bg-ink px-2 py-0.5 font-mono text-[11px] font-semibold text-paper tabular-nums">
                          <QuillSparkIcon
                            className="h-3 w-3 text-paper"
                            accent="#FFE680"
                          />
                          {Math.round(block.aiPriorityScore)}
                        </span>
                      )}

                      {block.priority && (
                        <StampBadge tone={pStyle.stampTone} tilt={-1}>
                          {block.priority}
                        </StampBadge>
                      )}

                      <span className="border border-ink/15 bg-paper-deep/75 px-2 py-0.5 font-body text-[11px] text-ink-soft capitalize">
                        {block.category.replace("_", " ")}
                      </span>
                    </div>

                    {block.aiRationale && (
                      <p className="font-body text-[13px] text-ink-soft leading-relaxed max-w-[66ch]">
                        {block.aiRationale}
                      </p>
                    )}
                  </div>

                  {/* Action Controls */}
                  {!isCompleted && !isSkipped ? (
                    <div className="flex flex-wrap items-center gap-1.5 shrink-0 pt-0.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onCompleteEarly(block)}
                        className="inline-flex h-8 items-center gap-1.5 bg-sticky-mint/75 border border-ledger-green/45 px-2.5 text-xs font-semibold text-ink hover:bg-sticky-mint transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ledger-green"
                        title="Mark completed and optimize remaining day"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5 text-ledger-green" />
                        )}
                        Done
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onDelay(block, 30)}
                        className="inline-flex h-8 items-center gap-1 bg-paper border border-ink/25 px-2.5 font-mono text-xs font-medium text-ink hover:bg-sticky-butter/75 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen"
                        title="Delay by 30 minutes and realign"
                      >
                        <FastForward className="h-3.5 w-3.5" />
                        +30m
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onDelay(block, 60)}
                        className="inline-flex h-8 items-center bg-paper border border-ink/25 px-2.5 font-mono text-xs font-medium text-ink hover:bg-sticky-butter/75 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen"
                        title="Delay by 1 hour and realign"
                      >
                        +1h
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onSkip(block)}
                        className="inline-flex h-8 items-center gap-1 bg-paper border border-ink/20 px-2.5 text-xs font-medium text-ink-soft hover:bg-paper-deep hover:text-ink transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen"
                        title="Skip this block and realign"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                        Skip
                      </button>
                    </div>
                  ) : (
                    <StampBadge
                      tone={isCompleted ? "green" : "ink"}
                      tilt={isCompleted ? -2 : 1}
                      className="shrink-0"
                    >
                      {isCompleted && <CheckCircle2 className="h-3 w-3" />}
                      {block.status}
                    </StampBadge>
                  )}
                </div>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
