"use client";

import React, { useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowsClockwise,
  CheckCircle,
  ClockCountdown,
  Lightning,
  LockSimple,
  WarningCircle,
} from "@phosphor-icons/react";

type ScenarioId = "baseline" | "delayed" | "early" | "urgent";

interface DemoBlock {
  id: string;
  time: string;
  title: string;
  kind: "fixed" | "task" | "urgent";
  score?: number;
  stateLabel: string;
  shifted?: boolean;
}

interface ScenarioConfig {
  id: ScenarioId;
  buttonLabel: string;
  icon: React.ElementType;
  solverSummary: string;
  deferredNote: string | null;
  blocks: DemoBlock[];
}

const SCENARIOS: Record<ScenarioId, ScenarioConfig> = {
  baseline: {
    id: "baseline",
    buttonLabel: "Baseline Day",
    icon: CheckCircle,
    solverSummary:
      "Three coursework blocks packed cleanly around CS410 Lecture and Systems Lab with 15-minute recovery buffers.",
    deferredNote: null,
    blocks: [
      {
        id: "b-methodology",
        time: "08:00 - 09:15",
        title: "Final Project Methodology Draft",
        kind: "task",
        score: 95,
        stateLabel: "Deep Focus",
      },
      {
        id: "b-lecture",
        time: "09:30 - 11:00",
        title: "CS410 Artificial Intelligence Lecture",
        kind: "fixed",
        stateLabel: "Locked Anchor",
      },
      {
        id: "b-bcnf",
        time: "11:15 - 12:15",
        title: "Database BCNF Normalization Lab",
        kind: "task",
        score: 84,
        stateLabel: "Scheduled",
      },
      {
        id: "b-lab",
        time: "14:00 - 15:30",
        title: "Software Engineering Systems Lab",
        kind: "fixed",
        stateLabel: "Locked Anchor",
      },
      {
        id: "b-slides",
        time: "15:45 - 16:30",
        title: "Group Capstone Slide Polish",
        kind: "task",
        score: 68,
        stateLabel: "Scheduled",
      },
    ],
  },
  delayed: {
    id: "delayed",
    buttonLabel: "Lab Delayed +45m",
    icon: ClockCountdown,
    solverSummary:
      "Morning draft ran 45 minutes late. CS410 Lecture stayed immovable, so remaining coursework shifted into afternoon pockets.",
    deferredNote:
      "Group Capstone Slide Polish (due in 2 days) moved to tomorrow's morning queue to protect your 17:30 cutoff.",
    blocks: [
      {
        id: "b-lecture",
        time: "09:30 - 11:00",
        title: "CS410 Artificial Intelligence Lecture",
        kind: "fixed",
        stateLabel: "Locked Anchor",
      },
      {
        id: "b-methodology",
        time: "11:15 - 12:45",
        title: "Final Project Methodology Draft",
        kind: "task",
        score: 95,
        stateLabel: "Shifted +3h 15m",
        shifted: true,
      },
      {
        id: "b-lab",
        time: "14:00 - 15:30",
        title: "Software Engineering Systems Lab",
        kind: "fixed",
        stateLabel: "Locked Anchor",
      },
      {
        id: "b-bcnf",
        time: "15:45 - 16:45",
        title: "Database BCNF Normalization Lab",
        kind: "task",
        score: 84,
        stateLabel: "Shifted +4h 30m",
        shifted: true,
      },
    ],
  },
  early: {
    id: "early",
    buttonLabel: "Finished Draft Early",
    icon: ArrowsClockwise,
    solverSummary:
      "Methodology Draft completed 25 minutes ahead of plan. Afternoon slide work pulled into the late-morning slot, opening your evening.",
    deferredNote: null,
    blocks: [
      {
        id: "b-methodology",
        time: "08:00 - 08:50",
        title: "Final Project Methodology Draft",
        kind: "task",
        score: 95,
        stateLabel: "Done 25m Early",
      },
      {
        id: "b-lecture",
        time: "09:30 - 11:00",
        title: "CS410 Artificial Intelligence Lecture",
        kind: "fixed",
        stateLabel: "Locked Anchor",
      },
      {
        id: "b-bcnf",
        time: "11:15 - 12:15",
        title: "Database BCNF Normalization Lab",
        kind: "task",
        score: 84,
        stateLabel: "On Track",
      },
      {
        id: "b-slides",
        time: "12:30 - 13:15",
        title: "Group Capstone Slide Polish",
        kind: "task",
        score: 68,
        stateLabel: "Pulled Earlier",
        shifted: true,
      },
      {
        id: "b-lab",
        time: "14:00 - 15:30",
        title: "Software Engineering Systems Lab",
        kind: "fixed",
        stateLabel: "Locked Anchor",
      },
    ],
  },
  urgent: {
    id: "urgent",
    buttonLabel: "Urgent Quiz Added",
    icon: Lightning,
    solverSummary:
      "Added surprise ML Pop Quiz Prep due tonight. Bedrock scored it 97 and promoted it into the 11:15 focus window.",
    deferredNote: null,
    blocks: [
      {
        id: "b-methodology",
        time: "08:00 - 09:15",
        title: "Final Project Methodology Draft",
        kind: "task",
        score: 95,
        stateLabel: "Completed",
      },
      {
        id: "b-lecture",
        time: "09:30 - 11:00",
        title: "CS410 Artificial Intelligence Lecture",
        kind: "fixed",
        stateLabel: "Locked Anchor",
      },
      {
        id: "b-urgent-quiz",
        time: "11:15 - 12:00",
        title: "Machine Learning Pop Quiz Prep",
        kind: "urgent",
        score: 97,
        stateLabel: "Inserted Priority #1",
        shifted: true,
      },
      {
        id: "b-lab",
        time: "14:00 - 15:30",
        title: "Software Engineering Systems Lab",
        kind: "fixed",
        stateLabel: "Locked Anchor",
      },
      {
        id: "b-bcnf",
        time: "15:45 - 16:45",
        title: "Database BCNF Normalization Lab",
        kind: "task",
        score: 84,
        stateLabel: "Realigned",
        shifted: true,
      },
    ],
  },
};

export function RealignmentSandbox() {
  const [activeId, setActiveId] = useState<ScenarioId>("baseline");
  const reduceMotion = useReducedMotion();
  const current = SCENARIOS[activeId];

  return (
    <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-5 sm:p-8 shadow-[0_12px_40px_rgba(24,24,27,0.05)] dark:shadow-none">
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div
          role="tablist"
          aria-label="Schedule disruption scenarios"
          className="flex flex-wrap items-center gap-2"
        >
          {(Object.keys(SCENARIOS) as ScenarioId[]).map((id) => {
            const item = SCENARIOS[id];
            const Icon = item.icon;
            const selected = activeId === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveId(id)}
                className={`cursor-pointer min-h-[44px] inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs sm:text-sm font-medium transition-colors active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 ${
                  selected
                    ? "bg-zinc-900 text-zinc-50 dark:bg-zinc-100 dark:text-zinc-950"
                    : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
                }`}
              >
                <Icon size={16} weight={selected ? "fill" : "regular"} />
                {item.buttonLabel}
              </button>
            );
          })}
        </div>

        <span className="font-mono text-xs text-zinc-500 dark:text-zinc-400">
          Zero-overlap solver active
        </span>
      </div>

      <div className="mt-5 rounded-2xl bg-zinc-50 dark:bg-zinc-950/70 border border-zinc-200/80 dark:border-zinc-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <svg
            viewBox="0 0 36 28"
            aria-hidden="true"
            focusable="false"
            className="h-6 w-8 shrink-0 text-orange-600 dark:text-orange-500 mt-0.5"
          >
            <path
              d="M3 6 C 12 6, 16 18, 30 18 M24 13 L31 18 L24 23"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {current.solverSummary}
          </p>
        </div>
      </div>

      <div className="mt-5 space-y-2.5">
        {current.blocks.map((block) => {
          const isFixed = block.kind === "fixed";
          const isUrgent = block.kind === "urgent";

          return (
            <motion.div
              key={block.id}
              layout={!reduceMotion}
              transition={{
                type: "spring",
                stiffness: 320,
                damping: 30,
              }}
              className={`rounded-2xl border px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 transition-colors ${
                isFixed
                  ? "border-zinc-300/80 bg-zinc-100/90 text-zinc-700 dark:border-zinc-800 dark:bg-zinc-800/60 dark:text-zinc-300"
                  : isUrgent || block.shifted
                    ? "border-orange-600/40 bg-orange-50/70 text-zinc-900 dark:border-orange-500/40 dark:bg-orange-950/25 dark:text-zinc-100"
                    : "border-zinc-200 bg-white text-zinc-900 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="font-mono text-xs font-medium text-zinc-500 dark:text-zinc-400 w-28 shrink-0">
                  {block.time}
                </span>

                {isFixed ? (
                  <LockSimple
                    size={16}
                    className="text-zinc-500 dark:text-zinc-400 shrink-0"
                  />
                ) : (
                  <span className="h-2.5 w-1 rounded-full bg-orange-600 dark:bg-orange-500 shrink-0" />
                )}

                <span className="text-sm font-medium truncate">
                  {block.title}
                </span>
              </div>

              <div className="flex items-center gap-2.5 self-end sm:self-auto shrink-0">
                {typeof block.score === "number" && (
                  <span className="font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-300 bg-zinc-100 dark:bg-zinc-800 rounded-full px-2.5 py-0.5">
                    Priority {block.score}
                  </span>
                )}
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    isFixed
                      ? "bg-zinc-200/80 text-zinc-700 dark:bg-zinc-700/70 dark:text-zinc-300"
                      : block.shifted || isUrgent
                        ? "bg-orange-600 text-white dark:bg-orange-500 dark:text-zinc-950"
                        : "bg-zinc-100 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300"
                  }`}
                >
                  {block.stateLabel}
                </span>
              </div>
            </motion.div>
          );
        })}
      </div>

      {current.deferredNote && (
        <div className="mt-4 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-zinc-950/50 px-4 py-3 flex items-start gap-2.5 text-xs text-zinc-600 dark:text-zinc-400">
          <WarningCircle
            size={16}
            className="text-orange-600 dark:text-orange-500 shrink-0 mt-0.5"
          />
          <span>{current.deferredNote}</span>
        </div>
      )}
    </div>
  );
}
