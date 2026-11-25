"use client";

import {
  CheckCircle2,
  Clock,
  Coffee,
  FastForward,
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
}

function getPriorityStyle(priority: ScheduleBlock["priority"]) {
  switch (priority) {
    case "critical":
      return {
        border: "border-l-[#ef4444]",
        badge: "bg-red-50 text-red-700 border-red-200",
      };
    case "high":
      return {
        border: "border-l-[#f59e0b]",
        badge: "bg-amber-50 text-amber-800 border-amber-200",
      };
    case "medium":
      return {
        border: "border-l-indigo-500",
        badge: "bg-indigo-50 text-indigo-700 border-indigo-200",
      };
    default:
      return {
        border: "border-l-emerald-500",
        badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
      };
  }
}

export function ScheduleTimeline({
  blocks,
  busyActionId,
  onCompleteEarly,
  onDelay,
  onSkip,
}: ScheduleTimelineProps) {
  if (blocks.length === 0) {
    return (
      <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
        <Clock className="h-10 w-10 text-slate-400 mx-auto mb-3" />
        <h3 className="text-base font-semibold text-slate-900">
          No schedule blocks generated for this date
        </h3>
        <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
          Click Generate AI Schedule above to score your pending tasks and align
          them into open time windows around your fixed routine.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {blocks.map((block) => {
        const isBusy = busyActionId === block.id;

        if (block.blockType === "break") {
          return (
            <div
              key={block.id}
              className="flex items-center justify-between rounded-xl border border-slate-200/80 bg-slate-50 px-4 py-2.5 text-xs text-slate-600"
            >
              <div className="flex items-center gap-3">
                <span className="font-mono font-medium text-slate-500 w-28 shrink-0">
                  {block.startTime} - {block.endTime}
                </span>
                <Coffee className="h-3.5 w-3.5 text-slate-400" />
                <span className="font-medium text-slate-700">
                  {block.title}
                </span>
              </div>
              <span className="text-[11px] text-slate-400">
                Transition Buffer
              </span>
            </div>
          );
        }

        if (block.blockType === "fixed") {
          return (
            <div
              key={block.id}
              className="rounded-xl border border-slate-200 bg-[#131729] text-slate-100 px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-xs font-medium text-slate-300 w-28 shrink-0">
                  {block.startTime} - {block.endTime}
                </span>
                <Lock className="h-4 w-4 text-amber-400 shrink-0" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-white truncate">
                    {block.title}
                  </p>
                  <p className="text-[11px] text-slate-400 capitalize">
                    Fixed {block.category} commitment
                  </p>
                </div>
              </div>
              <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] font-medium text-slate-200">
                Locked Anchor
              </span>
            </div>
          );
        }

        const pStyle = getPriorityStyle(block.priority);
        const isCompleted = block.status === "completed";
        const isSkipped = block.status === "skipped";

        return (
          <div
            key={block.id}
            className={`rounded-xl border border-slate-200 border-l-4 ${
              pStyle.border
            } bg-white p-4 shadow-xs transition-all ${
              isCompleted ? "opacity-75 bg-emerald-50/30" : ""
            } ${isSkipped ? "opacity-55" : ""}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div className="flex items-start gap-3 min-w-0">
                <span className="font-mono text-xs font-semibold text-slate-600 bg-slate-100 rounded-md px-2 py-1 shrink-0 mt-0.5">
                  {block.startTime} - {block.endTime}
                </span>
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3
                      className={`text-sm font-semibold text-slate-900 ${
                        isCompleted ? "line-through text-slate-500" : ""
                      }`}
                    >
                      {block.title}
                    </h3>
                    {block.aiPriorityScore !== null && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 border border-indigo-200 px-2 py-0.5 text-[11px] font-semibold text-indigo-700">
                        <Sparkles className="h-3 w-3" />
                        AI {Math.round(block.aiPriorityScore)}
                      </span>
                    )}
                    {block.priority && (
                      <span
                        className={`rounded-full border px-2 py-0.5 text-[11px] font-medium capitalize ${pStyle.badge}`}
                      >
                        {block.priority}
                      </span>
                    )}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-600 capitalize">
                      {block.category.replace("_", " ")}
                    </span>
                  </div>

                  {block.aiRationale && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {block.aiRationale}
                    </p>
                  )}
                </div>
              </div>

              {!isCompleted && !isSkipped ? (
                <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onCompleteEarly(block)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1.5 text-xs font-medium text-emerald-700 hover:bg-emerald-100 transition-colors disabled:opacity-50"
                    title="Mark completed and optimize remaining day"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Done
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onDelay(block, 30)}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 transition-colors disabled:opacity-50"
                    title="Delay by 30 minutes and realign"
                  >
                    <FastForward className="h-3.5 w-3.5" />
                    +30m
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onDelay(block, 60)}
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-50 border border-amber-200 px-2.5 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100 transition-colors disabled:opacity-50"
                    title="Delay by 1 hour and realign"
                  >
                    +1h
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => onSkip(block)}
                    className="inline-flex items-center gap-1 rounded-lg bg-slate-100 border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-200 transition-colors disabled:opacity-50"
                    title="Skip this block and realign"
                  >
                    <SkipForward className="h-3.5 w-3.5" />
                    Skip
                  </button>
                </div>
              ) : (
                <span
                  className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize shrink-0 ${
                    isCompleted
                      ? "bg-emerald-100 text-emerald-800"
                      : "bg-slate-200 text-slate-700"
                  }`}
                >
                  {block.status}
                </span>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
