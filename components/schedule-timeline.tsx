"use client";

import {
  CheckCircle2,
  Clock,
  Coffee,
  FastForward,
  Loader2,
  Lock,
  SkipForward,
  Sparkles,
} from "lucide-react";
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

function getPriorityStyle(priority: ScheduleBlock["priority"]) {
  switch (priority) {
    case "critical":
      return {
        railDot: "bg-red-500 ring-red-100",
        accent: "border-l-red-500",
        badge: "bg-red-50 text-red-700 border-red-200/80",
      };
    case "high":
      return {
        railDot: "bg-amber-500 ring-amber-100",
        accent: "border-l-amber-500",
        badge: "bg-amber-50 text-amber-800 border-amber-200/80",
      };
    case "medium":
      return {
        railDot: "bg-orange-500 ring-orange-100",
        accent: "border-l-orange-500",
        badge: "bg-orange-50 text-orange-800 border-orange-200/80",
      };
    default:
      return {
        railDot: "bg-teal-500 ring-teal-100",
        accent: "border-l-teal-500",
        badge: "bg-teal-50 text-teal-800 border-teal-200/80",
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
      <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-14 text-center">
        <div className="mx-auto mb-3.5 flex h-11 w-11 items-center justify-center rounded-full bg-zinc-100 text-zinc-500">
          <Clock className="h-5 w-5" />
        </div>
        <h3 className="text-base font-semibold text-zinc-900">
          No schedule blocks for this day yet
        </h3>
        <p className="mt-1.5 text-sm text-zinc-500 max-w-md mx-auto leading-relaxed">
          AlignAI will score your pending tasks by urgency and pack focus blocks
          around your fixed lectures and routine.
        </p>
        {onGenerate && (
          <button
            type="button"
            disabled={generating}
            onClick={onGenerate}
            className="mt-5 inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-2"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 text-orange-400" />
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
            <div key={block.id} className="grid grid-cols-[64px_20px_1fr] sm:grid-cols-[76px_24px_1fr] gap-2 sm:gap-3">
              {/* Time Column */}
              <div className="pt-2 text-right pr-1">
                <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                  {block.startTime}
                </span>
              </div>

              {/* Timeline Spine */}
              <div className="relative flex flex-col items-center">
                <span className="mt-3 h-1.5 w-1.5 rounded-full bg-zinc-300 shrink-0 z-10" />
                {!isLast && (
                  <span className="w-px flex-1 bg-zinc-200/90 mt-1" />
                )}
              </div>

              {/* Break Pill Row */}
              <div className="pb-2.5 pt-0.5">
                <div className="flex items-center justify-between gap-2 rounded-lg border border-dashed border-zinc-200/90 bg-zinc-50/70 px-3.5 py-2 text-xs text-zinc-500">
                  <div className="flex items-center gap-2 min-w-0">
                    <Coffee className="h-3.5 w-3.5 text-zinc-400 shrink-0" />
                    <span className="font-medium text-zinc-600 truncate">
                      {block.title}
                    </span>
                  </div>
                  <span className="font-mono text-[11px] text-zinc-400 tabular-nums shrink-0">
                    {duration}
                  </span>
                </div>
              </div>
            </div>
          );
        }

        if (block.blockType === "fixed") {
          return (
            <div key={block.id} className="grid grid-cols-[64px_20px_1fr] sm:grid-cols-[76px_24px_1fr] gap-2 sm:gap-3">
              {/* Time Column */}
              <div className="pt-3 text-right pr-1 leading-tight">
                <span className="font-mono text-xs font-medium text-zinc-600 tabular-nums block">
                  {block.startTime}
                </span>
                <span className="font-mono text-[11px] text-zinc-400 tabular-nums block mt-0.5">
                  {block.endTime}
                </span>
              </div>

              {/* Timeline Spine */}
              <div className="relative flex flex-col items-center">
                <span className="mt-4 h-2.5 w-2.5 rounded-sm bg-zinc-400 ring-4 ring-zinc-100 shrink-0 z-10" />
                {!isLast && (
                  <span className="w-px flex-1 bg-zinc-200/90 mt-1" />
                )}
              </div>

              {/* Fixed Anchor Card */}
              <div className="pb-3">
                <div className="rounded-xl border border-zinc-200/90 bg-zinc-100/80 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white border border-zinc-200/80 text-zinc-500 shrink-0">
                      <Lock className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-zinc-800 truncate">
                        {block.title}
                      </p>
                      <p className="text-xs text-zinc-500 capitalize">
                        Fixed {block.category} · {duration}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-md bg-white border border-zinc-200/80 px-2.5 py-1 text-[11px] font-medium text-zinc-600 shrink-0">
                    Locked anchor
                  </span>
                </div>
              </div>
            </div>
          );
        }

        const pStyle = getPriorityStyle(block.priority);
        const isCompleted = block.status === "completed";
        const isSkipped = block.status === "skipped";

        return (
          <div key={block.id} className="grid grid-cols-[64px_20px_1fr] sm:grid-cols-[76px_24px_1fr] gap-2 sm:gap-3">
            {/* Time Column */}
            <div className="pt-3.5 text-right pr-1 leading-tight">
              <span className="font-mono text-xs font-semibold text-zinc-900 tabular-nums block">
                {block.startTime}
              </span>
              <span className="font-mono text-[11px] text-zinc-400 tabular-nums block mt-0.5">
                {block.endTime}
              </span>
              <span className="font-mono text-[10px] text-zinc-400 tabular-nums block mt-1">
                {duration}
              </span>
            </div>

            {/* Timeline Spine */}
            <div className="relative flex flex-col items-center">
              <span
                className={`mt-4 h-2.5 w-2.5 rounded-full ring-4 shrink-0 z-10 ${
                  isCompleted
                    ? "bg-emerald-500 ring-emerald-100"
                    : isSkipped
                      ? "bg-zinc-300 ring-zinc-100"
                      : pStyle.railDot
                }`}
              />
              {!isLast && <span className="w-px flex-1 bg-zinc-200/90 mt-1" />}
            </div>

            {/* Task Focus Block Card */}
            <div className="pb-3.5">
              <div
                className={`rounded-xl border border-zinc-200/90 border-l-[3px] ${
                  isCompleted
                    ? "border-l-emerald-500 bg-emerald-50/25 opacity-80"
                    : isSkipped
                      ? "border-l-zinc-300 bg-zinc-50/70 opacity-65"
                      : `${pStyle.accent} bg-white hover:border-zinc-300`
                } p-4 transition-colors`}
              >
                <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3
                        className={`text-sm font-semibold leading-snug ${
                          isCompleted
                            ? "line-through text-zinc-500"
                            : "text-zinc-950"
                        }`}
                      >
                        {block.title}
                      </h3>

                      {block.aiPriorityScore !== null && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-zinc-900 px-2 py-0.5 font-mono text-[11px] font-medium text-white tabular-nums">
                          <Sparkles className="h-3 w-3 text-orange-400" />
                          {Math.round(block.aiPriorityScore)}
                        </span>
                      )}

                      {block.priority && (
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${pStyle.badge}`}
                        >
                          {block.priority}
                        </span>
                      )}

                      <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 capitalize">
                        {block.category.replace("_", " ")}
                      </span>
                    </div>

                    {block.aiRationale && (
                      <p className="text-xs text-zinc-600 leading-relaxed max-w-[68ch]">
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
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-50 border border-emerald-200/90 px-2.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600"
                        title="Mark completed and optimize remaining day"
                      >
                        {isBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <CheckCircle2 className="h-3.5 w-3.5" />
                        )}
                        Done
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onDelay(block, 30)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-white border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-900 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
                        title="Delay by 30 minutes and realign"
                      >
                        <FastForward className="h-3.5 w-3.5" />
                        +30m
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onDelay(block, 60)}
                        className="inline-flex h-8 items-center rounded-lg bg-white border border-zinc-200 px-2.5 text-xs font-medium text-zinc-700 hover:bg-amber-50 hover:border-amber-200 hover:text-amber-900 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
                        title="Delay by 1 hour and realign"
                      >
                        +1h
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => onSkip(block)}
                        className="inline-flex h-8 items-center gap-1 rounded-lg bg-white border border-zinc-200 px-2.5 text-xs font-medium text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
                        title="Skip this block and realign"
                      >
                        <SkipForward className="h-3.5 w-3.5" />
                        Skip
                      </button>
                    </div>
                  ) : (
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-xs font-medium capitalize shrink-0 ${
                        isCompleted
                          ? "bg-emerald-100/80 text-emerald-800"
                          : "bg-zinc-200/80 text-zinc-700"
                      }`}
                    >
                      {isCompleted && <CheckCircle2 className="h-3.5 w-3.5" />}
                      {block.status}
                    </span>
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
