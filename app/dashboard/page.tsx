"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  ChevronLeft,
  ChevronRight,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  X,
  Zap,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { ScheduleTimeline } from "@/components/schedule-timeline";
import type {
  RealignmentLog,
  ScheduleBlock,
  ScheduleDiffItem,
  Task,
  TaskCategory,
  TaskPriority,
  UnscheduledTaskItem,
} from "@/lib/types";

function getLocalTodayString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function shiftDateString(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d + deltaDays);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

const SHORT_WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatReadableDate(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return dateStr;
  const dt = new Date(Date.UTC(y, m - 1, d));
  const weekday = SHORT_WEEKDAYS[dt.getUTCDay()] ?? "";
  const month = SHORT_MONTHS[dt.getUTCMonth()] ?? "";
  return `${weekday}, ${month} ${d}`;
}

function getDefaultDeadlineInput(): string {
  const d = new Date();
  d.setHours(21, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function blockDurationMinutes(block: ScheduleBlock): number {
  const [sh, sm] = block.startTime.split(":").map(Number);
  const [eh, em] = block.endTime.split(":").map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return 0;
  return Math.max(0, eh * 60 + em - (sh * 60 + sm));
}

function formatTotalMinutes(mins: number): string {
  if (mins === 0) return "0m";
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  if (h === 0) return `${rem}m`;
  if (rem === 0) return `${h}h`;
  return `${h}h ${rem}m`;
}

interface ScheduleApiResponse {
  scheduleDate: string;
  blocks: ScheduleBlock[];
  tasks: Task[];
  pendingOrDeferredTasks: Task[];
  realignmentLogs: RealignmentLog[];
}

const DURATION_PRESETS = [30, 45, 60, 90];

export default function DashboardPage() {
  const todayStr = getLocalTodayString();
  const [scheduleDate, setScheduleDate] = useState(todayStr);
  const [blocks, setBlocks] = useState<ScheduleBlock[]>([]);
  const [queueTasks, setQueueTasks] = useState<Task[]>([]);
  const [unscheduledItems, setUnscheduledItems] = useState<
    UnscheduledTaskItem[]
  >([]);
  const [logs, setLogs] = useState<RealignmentLog[]>([]);
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [aiProvider, setAiProvider] = useState<string | null>(null);
  const [lastDiff, setLastDiff] = useState<ScheduleDiffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [busyActionId, setBusyActionId] = useState<string | null>(null);

  // Urgent task modal state
  const [urgentModalOpen, setUrgentModalOpen] = useState(false);
  const [urgentTitle, setUrgentTitle] = useState("");
  const [urgentCategory, setUrgentCategory] =
    useState<TaskCategory>("assignment");
  const [urgentPriority, setUrgentPriority] =
    useState<TaskPriority>("critical");
  const [urgentMinutes, setUrgentMinutes] = useState(45);
  const [urgentDeadline, setUrgentDeadline] = useState(getDefaultDeadlineInput);

  const loadSchedule = useCallback(async (dateStr: string) => {
    try {
      const res = await fetch(`/api/schedule?date=${dateStr}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        if (res.status === 401) return;
        throw new Error("Failed to load schedule");
      }
      const data = (await res.json()) as ScheduleApiResponse;
      setBlocks(data.blocks);
      setQueueTasks(data.pendingOrDeferredTasks);
      setLogs(data.realignmentLogs);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not load daily schedule"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/schedule?date=${scheduleDate}`, { cache: "no-store" })
      .then(async (res) => {
        if (!res.ok) {
          if (res.status === 401) return null;
          throw new Error("Failed to load schedule");
        }
        return (await res.json()) as ScheduleApiResponse;
      })
      .then((data) => {
        if (!cancelled && data) {
          setBlocks(data.blocks);
          setQueueTasks(data.pendingOrDeferredTasks);
          setLogs(data.realignmentLogs);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(
            err instanceof Error
              ? err.message
              : "Could not load daily schedule"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [scheduleDate]);

  useEffect(() => {
    if (!urgentModalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setUrgentModalOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [urgentModalOpen]);

  function changeDate(nextDate: string) {
    if (!nextDate || nextDate === scheduleDate) return;
    setLoading(true);
    setLastDiff([]);
    setScheduleDate(nextDate);
  }

  async function handleGenerateSchedule() {
    setGenerating(true);
    setLastDiff([]);
    try {
      const res = await fetch("/api/schedule/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scheduleDate }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Failed to generate schedule");
      }
      setBlocks(data.blocks);
      setUnscheduledItems(data.unscheduledTasks ?? []);
      setAiSummary(data.aiSummary);
      setAiProvider(data.aiProvider);
      toast.success("Daily schedule generated");
      await loadSchedule(scheduleDate);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Schedule generation failed"
      );
    } finally {
      setGenerating(false);
    }
  }

  async function runRealignment(
    payload: Record<string, unknown>,
    idForBusy: string
  ) {
    setBusyActionId(idForBusy);
    try {
      const res = await fetch("/api/schedule/realign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheduleDate,
          ...payload,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Realignment failed");
      }
      setBlocks(data.blocks);
      setUnscheduledItems(data.unscheduledTasks ?? []);
      setLastDiff(data.diff ?? []);
      setAiSummary(data.aiSummary);
      setAiProvider(data.aiProvider);
      toast.success("Schedule realigned");
      await loadSchedule(scheduleDate);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Realignment failed");
    } finally {
      setBusyActionId(null);
    }
  }

  async function handleAddUrgentTask(e: React.FormEvent) {
    e.preventDefault();
    if (!urgentTitle.trim()) return;
    await runRealignment(
      {
        triggerEvent: "task_added",
        newTask: {
          title: urgentTitle.trim(),
          category: urgentCategory,
          userPriority: urgentPriority,
          estimatedMinutes: urgentMinutes,
          deadline: new Date(urgentDeadline).toISOString(),
        },
      },
      "urgent-modal"
    );
    setUrgentModalOpen(false);
    setUrgentTitle("");
  }

  const taskBlocks = blocks.filter((b) => b.blockType === "task");
  const completedCount = taskBlocks.filter(
    (b) => b.status === "completed"
  ).length;
  const fixedCount = blocks.filter((b) => b.blockType === "fixed").length;
  const totalFocusMinutes = taskBlocks.reduce(
    (acc, b) => acc + blockDurationMinutes(b),
    0
  );
  const completionPct =
    taskBlocks.length > 0
      ? Math.round((completedCount / taskBlocks.length) * 100)
      : 0;
  const isToday = scheduleDate === todayStr;

  return (
    <AppShell
      title="Today's Schedule"
      subtitle="Time-blocked study plan with live mid-day realignment"
      headerActions={
        <button
          type="button"
          disabled={generating}
          onClick={handleGenerateSchedule}
          className="inline-flex h-10 items-center gap-2 rounded-lg bg-zinc-900 px-3.5 sm:px-4 text-xs sm:text-sm font-medium text-white hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-1"
        >
          {generating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4 text-orange-400" />
          )}
          <span className="hidden sm:inline">Generate schedule</span>
          <span className="sm:hidden">Generate</span>
        </button>
      }
    >
      {/* Workspace Toolbar: Date Stepper + Secondary Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-zinc-200 bg-white overflow-hidden">
            <button
              type="button"
              onClick={() => changeDate(shiftDateString(scheduleDate, -1))}
              aria-label="Previous day"
              className="inline-flex h-10 w-9 items-center justify-center text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 border-r border-zinc-200 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <label className="inline-flex h-10 items-center gap-2 px-3 text-sm font-medium text-zinc-900 cursor-pointer">
              <Calendar className="h-4 w-4 text-zinc-400 shrink-0" />
              <input
                type="date"
                aria-label="Schedule date"
                value={scheduleDate}
                onChange={(e) => changeDate(e.target.value)}
                className="bg-transparent font-mono text-xs sm:text-sm font-medium text-zinc-900 focus:outline-none cursor-pointer"
              />
            </label>
            <button
              type="button"
              onClick={() => changeDate(shiftDateString(scheduleDate, 1))}
              aria-label="Next day"
              className="inline-flex h-10 w-9 items-center justify-center text-zinc-500 hover:bg-zinc-50 hover:text-zinc-900 border-l border-zinc-200 transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <span className="text-sm font-medium text-zinc-600 px-1">
            {formatReadableDate(scheduleDate)}
          </span>

          {!isToday && (
            <button
              type="button"
              onClick={() => changeDate(todayStr)}
              className="inline-flex h-8 items-center rounded-md border border-zinc-200 bg-white px-2.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
            >
              Back to today
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setUrgentModalOpen(true)}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50/70 px-3.5 text-xs sm:text-sm font-medium text-orange-800 hover:bg-orange-100/80 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
          >
            <Plus className="h-4 w-4 text-orange-600" />
            Add urgent task
          </button>

          {blocks.length > 0 && (
            <button
              type="button"
              disabled={busyActionId !== null}
              onClick={() =>
                runRealignment({ triggerEvent: "manual_replan" }, "manual")
              }
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 text-xs sm:text-sm font-medium text-zinc-700 hover:bg-zinc-50 hover:text-zinc-950 transition-colors cursor-pointer disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  busyActionId === "manual" ? "animate-spin" : ""
                }`}
              />
              Re-optimize
            </button>
          )}
        </div>
      </div>

      {/* Day Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
        <div className="rounded-xl border border-zinc-200/90 bg-white px-4 py-3">
          <p className="text-xs text-zinc-500">Focus blocks</p>
          <div className="mt-1 flex items-baseline gap-2">
            <span className="font-mono text-xl font-semibold text-zinc-950 tabular-nums">
              {completedCount}/{taskBlocks.length}
            </span>
            <span className="text-xs text-zinc-500">done</span>
          </div>
          <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
            <div
              className="h-full rounded-full bg-emerald-500 transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </div>

        <div className="rounded-xl border border-zinc-200/90 bg-white px-4 py-3">
          <p className="text-xs text-zinc-500">Scheduled focus</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-950 tabular-nums">
            {formatTotalMinutes(totalFocusMinutes)}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Packed around anchors
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/90 bg-white px-4 py-3">
          <p className="text-xs text-zinc-500">Fixed anchors</p>
          <p className="mt-1 font-mono text-xl font-semibold text-zinc-950 tabular-nums">
            {fixedCount}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Lectures & commitments
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200/90 bg-white px-4 py-3">
          <p className="text-xs text-zinc-500">Waiting in queue</p>
          <p className="mt-1 font-mono text-xl font-semibold text-orange-600 tabular-nums">
            {queueTasks.length}
          </p>
          <p className="mt-1 text-[11px] text-zinc-400">
            Pending or deferred
          </p>
        </div>
      </div>

      {/* AI Daily Brief */}
      {aiSummary && (
        <div className="mb-5 rounded-xl border border-orange-200/90 bg-orange-50/60 px-4 py-3.5 flex items-start gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-100 text-orange-700 shrink-0 mt-0.5">
            <Zap className="h-4 w-4" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-semibold text-orange-950">
                AI alignment brief
              </p>
              {aiProvider && (
                <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-medium text-zinc-600 border border-orange-200/80">
                  {aiProvider === "bedrock" ? "Amazon Bedrock" : "Local AI"}
                </span>
              )}
            </div>
            <p className="text-sm text-zinc-800 mt-1 leading-relaxed">
              {aiSummary}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAiSummary(null)}
            aria-label="Dismiss AI brief"
            className="rounded-md p-1 text-orange-700/70 hover:bg-orange-100 hover:text-orange-900 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Adaptive Realignment Diff Banner */}
      {lastDiff.length > 0 && (
        <div className="mb-5 rounded-xl border border-amber-200/90 bg-amber-50/70 p-4">
          <div className="flex items-center justify-between gap-2 mb-2.5">
            <p className="text-xs font-semibold text-amber-950">
              Realignment changes applied ({lastDiff.length})
            </p>
            <button
              type="button"
              onClick={() => setLastDiff([])}
              aria-label="Dismiss changes"
              className="rounded-md p-1 text-amber-800/70 hover:bg-amber-100 hover:text-amber-950 transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            {lastDiff.map((item, idx) => (
              <div
                key={`${item.title}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-lg bg-white border border-amber-200/80 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-zinc-900 truncate block">
                    {item.title}
                  </span>
                  <span className="text-[11px] text-zinc-500">
                    {item.reason}
                  </span>
                </div>
                <span className="font-mono text-[11px] font-medium text-amber-900 shrink-0 flex items-center gap-1 tabular-nums">
                  {item.fromTime && <span>{item.fromTime}</span>}
                  {item.fromTime && item.toTime && (
                    <ArrowRight className="h-3 w-3" />
                  )}
                  {item.toTime && <span>{item.toTime}</span>}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Main Two-Column Grid */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Timeline Column */}
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-semibold text-zinc-900">
              Daily timeline
            </h2>
            {blocks.length > 0 && (
              <span className="text-xs text-zinc-500">
                {blocks.length} scheduled slot{blocks.length === 1 ? "" : "s"}
              </span>
            )}
          </div>

          {loading ? (
            <div className="rounded-xl border border-zinc-200 bg-white p-12 flex items-center justify-center gap-3 text-sm text-zinc-500">
              <Loader2 className="h-5 w-5 animate-spin text-orange-600" />
              Loading daily schedule...
            </div>
          ) : (
            <ScheduleTimeline
              blocks={blocks}
              busyActionId={busyActionId}
              onGenerate={handleGenerateSchedule}
              generating={generating}
              onCompleteEarly={(block) =>
                runRealignment(
                  {
                    triggerEvent: "completed_early",
                    triggerBlockId: block.id,
                    triggerTaskId: block.taskId,
                  },
                  block.id
                )
              }
              onDelay={(block, delayMinutes) =>
                runRealignment(
                  {
                    triggerEvent: "task_delayed",
                    triggerBlockId: block.id,
                    triggerTaskId: block.taskId,
                    delayMinutes,
                  },
                  block.id
                )
              }
              onSkip={(block) =>
                runRealignment(
                  {
                    triggerEvent: "task_skipped",
                    triggerBlockId: block.id,
                    triggerTaskId: block.taskId,
                  },
                  block.id
                )
              }
            />
          )}
        </div>

        {/* Right Context Rail: Risks, Queue & Realignment Log */}
        <div className="lg:col-span-4 space-y-5">
          {/* Deadline Risk Alerts */}
          {unscheduledItems.some((u) => u.deadlineRisk) && (
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 space-y-2.5">
              <div className="flex items-center gap-2 text-red-900 font-semibold text-xs">
                <AlertTriangle className="h-4 w-4 text-red-600 shrink-0" />
                Deadline risks detected
              </div>
              {unscheduledItems
                .filter((u) => u.deadlineRisk)
                .map((item) => (
                  <div
                    key={item.taskId}
                    className="rounded-lg bg-white border border-red-200/80 p-3 text-xs"
                  >
                    <p className="font-semibold text-zinc-900">{item.title}</p>
                    <p className="text-red-700 mt-0.5 leading-snug">
                      {item.reason}
                    </p>
                  </div>
                ))}
            </div>
          )}

          {/* Unscheduled / Priority Queue */}
          <div className="rounded-xl border border-zinc-200/90 bg-white p-5">
            <div className="flex items-center justify-between mb-3.5">
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-zinc-900">
                  Priority queue
                </h2>
                <span className="rounded-md bg-zinc-100 px-2 py-0.5 font-mono text-[11px] font-semibold text-zinc-600 tabular-nums">
                  {queueTasks.length}
                </span>
              </div>
              <Link
                href="/tasks"
                className="text-xs font-medium text-orange-600 hover:text-orange-700 transition-colors"
              >
                Manage all
              </Link>
            </div>

            {queueTasks.length === 0 ? (
              <p className="text-xs text-zinc-500 leading-relaxed">
                All active tasks are placed into your timetable.
              </p>
            ) : (
              <div className="space-y-2">
                {queueTasks.slice(0, 6).map((task) => (
                  <div
                    key={task.id}
                    className="rounded-lg border border-zinc-200/80 bg-zinc-50/60 px-3 py-2.5 space-y-1 hover:border-zinc-300 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-zinc-900 leading-snug">
                        {task.title}
                      </p>
                      <span className="rounded-md bg-zinc-900 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white shrink-0 tabular-nums">
                        {task.aiPriorityScore !== null
                          ? Math.round(task.aiPriorityScore)
                          : "--"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-zinc-500">
                      <span className="capitalize">
                        {task.category.replace("_", " ")} ·{" "}
                        {task.estimatedMinutes}m
                      </span>
                      <span className="font-mono tabular-nums">
                        Due{" "}
                        {new Date(task.deadline).toLocaleDateString([], {
                          month: "short",
                          day: "numeric",
                        })}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Realignment History */}
          <div className="rounded-xl border border-zinc-200/90 bg-white p-5">
            <div className="flex items-center gap-2 mb-3.5">
              <History className="h-4 w-4 text-zinc-400" />
              <h2 className="text-sm font-semibold text-zinc-900">
                Realignment log
              </h2>
            </div>

            {logs.length === 0 ? (
              <p className="text-xs text-zinc-500 leading-relaxed">
                No adaptive changes logged for {formatReadableDate(scheduleDate)}.
                Use Done, +30m, Skip, or Add urgent task to replan.
              </p>
            ) : (
              <div className="space-y-3">
                {logs.slice(0, 4).map((log) => (
                  <div
                    key={log.id}
                    className="border-l-2 border-orange-400 pl-3 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-zinc-800 capitalize">
                        {log.triggerEvent.replace("_", " ")}
                      </span>
                      <span className="font-mono text-zinc-400 tabular-nums">
                        {new Date(log.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-zinc-600 leading-snug">
                      {log.aiSummary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Urgent Task Modal */}
      {urgentModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-[2px] px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="urgent-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setUrgentModalOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="urgent-modal-title"
                  className="text-base font-semibold text-zinc-950"
                >
                  Add urgent task & realign day
                </h3>
                <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                  Scores the task against today&apos;s queue and reshuffles open
                  focus blocks automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setUrgentModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddUrgentTask} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="urgent-title"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Task title
                </label>
                <input
                  id="urgent-title"
                  type="text"
                  required
                  autoFocus
                  value={urgentTitle}
                  onChange={(e) => setUrgentTitle(e.target.value)}
                  placeholder="e.g., Surprise Pop Quiz Preparation"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="urgent-category"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Category
                  </label>
                  <select
                    id="urgent-category"
                    value={urgentCategory}
                    onChange={(e) =>
                      setUrgentCategory(e.target.value as TaskCategory)
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  >
                    <option value="assignment">Assignment</option>
                    <option value="exam">Exam</option>
                    <option value="academic">Academic</option>
                    <option value="group_work">Group Work</option>
                    <option value="personal">Personal</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="urgent-priority"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Priority
                  </label>
                  <select
                    id="urgent-priority"
                    value={urgentPriority}
                    onChange={(e) =>
                      setUrgentPriority(e.target.value as TaskPriority)
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label
                    htmlFor="urgent-minutes"
                    className="text-xs font-medium text-zinc-700"
                  >
                    Duration (minutes)
                  </label>
                  <div className="flex items-center gap-1">
                    {DURATION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setUrgentMinutes(preset)}
                        className={`rounded px-1.5 py-0.5 font-mono text-[11px] transition-colors cursor-pointer ${
                          urgentMinutes === preset
                            ? "bg-zinc-900 text-white"
                            : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                        }`}
                      >
                        {preset}m
                      </button>
                    ))}
                  </div>
                </div>
                <input
                  id="urgent-minutes"
                  type="number"
                  min={10}
                  max={480}
                  required
                  value={urgentMinutes}
                  onChange={(e) => setUrgentMinutes(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="urgent-deadline"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Deadline
                </label>
                <input
                  id="urgent-deadline"
                  type="datetime-local"
                  required
                  value={urgentDeadline}
                  onChange={(e) => setUrgentDeadline(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setUrgentModalOpen(false)}
                  className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyActionId === "urgent-modal"}
                  className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {busyActionId === "urgent-modal" && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Add & realign
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
