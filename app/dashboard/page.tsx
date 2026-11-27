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
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import { QuillSparkIcon } from "@/components/paper/paper-icons";
import {
  NotebookPage,
  paperBtn,
  paperInput,
  PaperModal,
  penBtn,
  primaryBtn,
  ScribbleUnderline,
  Slip,
  StampBadge,
  StickyNote,
} from "@/components/paper/paper-primitives";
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
      subtitle="Time-blocked study notebook with live mid-day realignment"
      headerActions={
        <button
          type="button"
          disabled={generating}
          onClick={handleGenerateSchedule}
          className={`${primaryBtn} h-10 text-xs sm:text-sm`}
        >
          {generating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <QuillSparkIcon className="h-4 w-4 text-paper" accent="#FFE680" />
          )}
          <span className="hidden sm:inline">Generate schedule</span>
          <span className="sm:hidden">Generate</span>
        </button>
      }
    >
      {/* Workspace Toolbar: Date Stepper + Secondary Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 mb-6">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center border border-ink/25 bg-paper shadow-sheet overflow-hidden">
            <button
              type="button"
              onClick={() => changeDate(shiftDateString(scheduleDate, -1))}
              aria-label="Previous day"
              className="inline-flex h-10 w-9 items-center justify-center text-ink-soft hover:bg-paper-deep hover:text-ink border-r border-ink/15 transition-colors cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <label className="inline-flex h-10 items-center gap-2 px-3 text-sm font-medium text-ink cursor-pointer">
              <Calendar className="h-4 w-4 text-pen shrink-0" />
              <input
                type="date"
                aria-label="Schedule date"
                value={scheduleDate}
                onChange={(e) => changeDate(e.target.value)}
                className="bg-transparent font-mono text-xs sm:text-sm font-semibold text-ink focus:outline-none cursor-pointer"
              />
            </label>
            <button
              type="button"
              onClick={() => changeDate(shiftDateString(scheduleDate, 1))}
              aria-label="Next day"
              className="inline-flex h-10 w-9 items-center justify-center text-ink-soft hover:bg-paper-deep hover:text-ink border-l border-ink/15 transition-colors cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <span className="relative inline-block font-display text-base text-ink px-1">
            {formatReadableDate(scheduleDate)}
            {isToday && <ScribbleUnderline seedKey="today-date" />}
          </span>

          {!isToday && (
            <button
              type="button"
              onClick={() => changeDate(todayStr)}
              className={`${paperBtn} h-8 px-3 text-xs`}
            >
              Back to today
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setUrgentModalOpen(true)}
            className={`${penBtn} h-10 text-xs sm:text-sm`}
          >
            <Plus className="h-4 w-4" />
            Add urgent task
          </button>

          {blocks.length > 0 && (
            <button
              type="button"
              disabled={busyActionId !== null}
              onClick={() =>
                runRealignment({ triggerEvent: "manual_replan" }, "manual")
              }
              className={`${paperBtn} h-10 text-xs sm:text-sm`}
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

      {/* Day Summary Strip — Four Pinned Post-it Sticky Notes */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-7 pt-1">
        <StickyNote tone="mint" tilt={-1.1} className="px-4 py-3.5">
          <p className="font-hand text-base text-ink/85 leading-none">
            Focus blocks
          </p>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-display text-2xl text-ink tabular-nums">
              {completedCount}/{taskBlocks.length}
            </span>
            <span className="font-body text-xs text-ink-soft">done</span>
          </div>
          <div className="mt-2 h-2 w-full bg-paper/75 border border-ink/20 overflow-hidden">
            <div
              className="h-full bg-ledger-green transition-all duration-300"
              style={{ width: `${completionPct}%` }}
            />
          </div>
        </StickyNote>

        <StickyNote tone="butter" tilt={0.8} className="px-4 py-3.5">
          <p className="font-hand text-base text-ink/85 leading-none">
            Scheduled focus
          </p>
          <p className="mt-1.5 font-display text-2xl text-ink tabular-nums">
            {formatTotalMinutes(totalFocusMinutes)}
          </p>
          <p className="mt-1 font-body text-xs text-ink-soft">
            Packed around anchors
          </p>
        </StickyNote>

        <StickyNote tone="sky" tilt={-0.6} className="px-4 py-3.5">
          <p className="font-hand text-base text-ink/85 leading-none">
            Fixed anchors
          </p>
          <p className="mt-1.5 font-display text-2xl text-ink tabular-nums">
            {fixedCount}
          </p>
          <p className="mt-1 font-body text-xs text-ink-soft">
            Lectures &amp; routine
          </p>
        </StickyNote>

        <StickyNote tone="rose" tilt={1.1} className="px-4 py-3.5">
          <p className="font-hand text-base text-ink/85 leading-none">
            Waiting in queue
          </p>
          <p className="mt-1.5 font-display text-2xl text-pen tabular-nums">
            {queueTasks.length}
          </p>
          <p className="mt-1 font-body text-xs text-ink-soft">
            Pending or deferred
          </p>
        </StickyNote>
      </div>

      {/* AI Daily Brief — Pinned Desk Note */}
      {aiSummary && (
        <StickyNote
          tone="butter"
          tilt={-0.3}
          tape
          interactive={false}
          className="mb-6 px-5 py-4"
        >
          <div className="flex items-start gap-3">
            <div className="flex h-8 w-8 items-center justify-center bg-paper border border-ink/25 text-ink shrink-0 mt-0.5">
              <QuillSparkIcon className="h-4 w-4 text-ink" accent="#FFC2CF" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <p className="font-display text-sm text-ink">
                  AI alignment brief
                </p>
                {aiProvider && (
                  <StampBadge tone="ink" tilt={-1}>
                    {aiProvider === "bedrock" ? "Amazon Bedrock" : "Local AI"}
                  </StampBadge>
                )}
              </div>
              <p className="font-body text-sm text-ink mt-1.5 leading-relaxed">
                {aiSummary}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setAiSummary(null)}
              aria-label="Dismiss AI brief"
              className="p-1 text-ink-soft hover:bg-paper/70 hover:text-ink transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </StickyNote>
      )}

      {/* Adaptive Realignment Diff Slip */}
      {lastDiff.length > 0 && (
        <Slip tilt={0.3} className="mb-6 border-pen/45 bg-paper-deep/90">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <StampBadge tone="pen" tilt={-1}>
                Realigned
              </StampBadge>
              <p className="font-display text-sm text-ink">
                {lastDiff.length} schedule change
                {lastDiff.length === 1 ? "" : "s"} applied
              </p>
            </div>
            <button
              type="button"
              onClick={() => setLastDiff([])}
              aria-label="Dismiss changes"
              className="p-1 text-ink-soft hover:bg-paper hover:text-ink transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {lastDiff.map((item, idx) => (
              <div
                key={`${item.title}-${idx}`}
                className="flex items-center justify-between gap-2 bg-paper border border-ink/20 px-3 py-2 text-xs shadow-[0_1px_0_#E6DCC0]"
              >
                <div className="min-w-0">
                  <span className="font-display text-ink truncate block">
                    {item.title}
                  </span>
                  <span className="font-body text-[11px] text-ink-soft">
                    {item.reason}
                  </span>
                </div>
                <span className="font-mono text-[11px] font-semibold text-pen shrink-0 flex items-center gap-1 tabular-nums">
                  {item.fromTime && <span>{item.fromTime}</span>}
                  {item.fromTime && item.toTime && (
                    <ArrowRight className="h-3 w-3" />
                  )}
                  {item.toTime && <span>{item.toTime}</span>}
                </span>
              </div>
            ))}
          </div>
        </Slip>
      )}

      {/* Main Two-Column Study Desk Grid */}
      <div className="grid gap-6 lg:grid-cols-12 items-start">
        {/* Left: Exercise Notebook Page Timeline */}
        <div className="lg:col-span-8 min-w-0">
          <NotebookPage>
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 mb-5 border-b border-rule">
              <div>
                <h2 className="font-display text-xl text-ink leading-[32px]">
                  Daily Study Sheet
                </h2>
                <p className="font-hand text-base text-ink-soft leading-none">
                  {formatReadableDate(scheduleDate)} · click Done, +30m, or Skip
                  to replan on the fly
                </p>
              </div>
              {blocks.length > 0 && (
                <StampBadge tone="ink" tilt={1}>
                  {blocks.length} slot{blocks.length === 1 ? "" : "s"}
                </StampBadge>
              )}
            </div>

            {loading ? (
              <div className="py-16 flex items-center justify-center gap-3 font-body text-sm text-ink-soft">
                <Loader2 className="h-5 w-5 animate-spin text-pen" />
                Opening today&apos;s notebook page...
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
          </NotebookPage>
        </div>

        {/* Right Context Rail: Deadline Risks, Library Slip Queue & Realignment Log */}
        <div className="lg:col-span-4 space-y-6 min-w-0">
          {/* Deadline Risk Alerts — Pinned Rose Post-it */}
          {unscheduledItems.some((u) => u.deadlineRisk) && (
            <StickyNote
              tone="rose"
              tilt={0.8}
              tape
              interactive={false}
              className="p-4 space-y-2.5"
            >
              <div className="flex items-center gap-2 text-pen font-display text-sm">
                <AlertTriangle className="h-4 w-4 text-pen shrink-0" />
                Deadline risks detected
              </div>
              {unscheduledItems
                .filter((u) => u.deadlineRisk)
                .map((item) => (
                  <div
                    key={item.taskId}
                    className="bg-paper/90 border border-pen/30 p-3 text-xs"
                  >
                    <p className="font-display text-ink">{item.title}</p>
                    <p className="font-body text-pen mt-0.5 leading-snug">
                      {item.reason}
                    </p>
                  </div>
                ))}
            </StickyNote>
          )}

          {/* Unscheduled / Priority Queue — Library Checkout Slip */}
          <Slip tilt={-0.4} tape>
            <div className="flex items-center justify-between mb-3.5 pb-2 border-b border-rule">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-base text-ink">
                  Priority Queue
                </h2>
                <span className="bg-paper-deep border border-ink/20 px-2 py-0.5 font-mono text-[11px] font-semibold text-ink tabular-nums">
                  {queueTasks.length}
                </span>
              </div>
              <Link
                href="/tasks"
                className="font-hand text-base font-semibold text-pen hover:underline"
              >
                Manage all →
              </Link>
            </div>

            {queueTasks.length === 0 ? (
              <p className="font-body text-xs text-ink-soft leading-relaxed">
                All active tasks are placed into your timetable.
              </p>
            ) : (
              <div className="space-y-2.5">
                {queueTasks.slice(0, 6).map((task) => (
                  <div
                    key={task.id}
                    className="border border-ink/20 bg-paper-deep/45 px-3 py-2.5 space-y-1 hover:bg-paper-deep/80 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="font-display text-xs text-ink leading-snug">
                        {task.title}
                      </p>
                      <span className="bg-ink px-1.5 py-0.5 font-mono text-[10px] font-semibold text-paper shrink-0 tabular-nums">
                        {task.aiPriorityScore !== null
                          ? Math.round(task.aiPriorityScore)
                          : "--"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between font-body text-[11px] text-ink-soft">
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
          </Slip>

          {/* Realignment History — Archival Log Slip */}
          <Slip tilt={0.5}>
            <div className="flex items-center gap-2 mb-3.5 pb-2 border-b border-rule">
              <History className="h-4 w-4 text-pen" />
              <h2 className="font-display text-base text-ink">
                Realignment Log
              </h2>
            </div>

            {logs.length === 0 ? (
              <p className="font-body text-xs text-ink-soft leading-relaxed">
                No adaptive changes logged for {formatReadableDate(scheduleDate)}.
                Use Done, +30m, Skip, or Add urgent task to replan.
              </p>
            ) : (
              <div className="space-y-3">
                {logs.slice(0, 4).map((log) => (
                  <div
                    key={log.id}
                    className="border-l-2 border-pen pl-3 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-display text-ink capitalize">
                        {log.triggerEvent.replace("_", " ")}
                      </span>
                      <span className="font-mono text-ink-soft/80 tabular-nums">
                        {new Date(log.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="font-body text-xs text-ink-soft leading-snug">
                      {log.aiSummary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Slip>
        </div>
      </div>

      {/* Urgent Task Modal — Portaled to document.body */}
      <PaperModal
        open={urgentModalOpen}
        onClose={() => setUrgentModalOpen(false)}
        titleId="urgent-modal-title"
        maxWidth="max-w-md"
      >
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-rule">
          <div>
            <h3
              id="urgent-modal-title"
              className="font-display text-lg text-ink"
            >
              Add urgent task &amp; realign day
            </h3>
            <p className="font-body text-xs text-ink-soft mt-1 leading-relaxed">
              Scores the task against today&apos;s queue and reshuffles open
              focus blocks automatically.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setUrgentModalOpen(false)}
            aria-label="Close modal"
            className="p-1.5 text-ink-soft hover:bg-paper-deep hover:text-ink transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleAddUrgentTask} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="urgent-title"
              className="block font-display text-xs text-ink mb-1.5"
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
              className={paperInput}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="urgent-category"
                className="block font-display text-xs text-ink mb-1.5"
              >
                Category
              </label>
              <select
                id="urgent-category"
                value={urgentCategory}
                onChange={(e) =>
                  setUrgentCategory(e.target.value as TaskCategory)
                }
                className={paperInput}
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
                className="block font-display text-xs text-ink mb-1.5"
              >
                Priority
              </label>
              <select
                id="urgent-priority"
                value={urgentPriority}
                onChange={(e) =>
                  setUrgentPriority(e.target.value as TaskPriority)
                }
                className={paperInput}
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
                className="font-display text-xs text-ink"
              >
                Duration (minutes)
              </label>
              <div className="flex items-center gap-1">
                {DURATION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setUrgentMinutes(preset)}
                    className={`px-1.5 py-0.5 font-mono text-[11px] border transition-colors cursor-pointer ${
                      urgentMinutes === preset
                        ? "bg-ink text-paper border-ink"
                        : "bg-paper-deep text-ink border-ink/20 hover:bg-sticky-butter"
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
              className={`${paperInput} font-mono`}
            />
          </div>

          <div>
            <label
              htmlFor="urgent-deadline"
              className="block font-display text-xs text-ink mb-1.5"
            >
              Deadline
            </label>
            <input
              id="urgent-deadline"
              type="datetime-local"
              required
              value={urgentDeadline}
              onChange={(e) => setUrgentDeadline(e.target.value)}
              className={`${paperInput} font-mono`}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-rule">
            <button
              type="button"
              onClick={() => setUrgentModalOpen(false)}
              className={`${paperBtn} text-xs`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={busyActionId === "urgent-modal"}
              className={`${penBtn} text-xs`}
            >
              {busyActionId === "urgent-modal" && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              )}
              Add &amp; realign
            </button>
          </div>
        </form>
      </PaperModal>
    </AppShell>
  );
}
