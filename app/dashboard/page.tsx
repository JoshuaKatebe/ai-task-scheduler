"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  History,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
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

function getDefaultDeadlineInput(): string {
  const d = new Date();
  d.setHours(21, 0, 0, 0);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

interface ScheduleApiResponse {
  scheduleDate: string;
  blocks: ScheduleBlock[];
  tasks: Task[];
  pendingOrDeferredTasks: Task[];
  realignmentLogs: RealignmentLog[];
}

export default function DashboardPage() {
  const [scheduleDate, setScheduleDate] = useState(getLocalTodayString);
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
      toast.success("Daily schedule generated and aligned");
      await loadSchedule(scheduleDate);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Schedule generation failed"
      );
    } finally {
      setGenerating(false);
    }
  }

  async function runRealignment(payload: Record<string, unknown>, idForBusy: string) {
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
      toast.success("Schedule adaptively realigned");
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
  const completedCount = taskBlocks.filter((b) => b.status === "completed").length;
  const fixedCount = blocks.filter((b) => b.blockType === "fixed").length;

  return (
    <AppShell
      title="Today's Schedule"
      subtitle="AI prioritization, time-blocked execution, and adaptive mid-day realignment"
    >
      {/* Top Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 shadow-2xs">
            <Calendar className="h-4 w-4 text-slate-500" />
            <input
              type="date"
              value={scheduleDate}
              onChange={(e) => {
                setLoading(true);
                setScheduleDate(e.target.value);
              }}
              className="text-sm font-medium text-slate-800 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-600">
            <span className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 font-medium">
              {taskBlocks.length} Focus Blocks ({completedCount} done)
            </span>
            <span className="rounded-lg bg-white border border-slate-200 px-2.5 py-1.5 font-medium">
              {fixedCount} Fixed Commitments
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setUrgentModalOpen(true)}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 hover:bg-slate-50 shadow-2xs transition-colors"
          >
            <Plus className="h-4 w-4 text-[#ef4444]" />
            Urgent Task & Realign
          </button>

          {blocks.length > 0 && (
            <button
              type="button"
              disabled={busyActionId !== null}
              onClick={() =>
                runRealignment({ triggerEvent: "manual_replan" }, "manual")
              }
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-xs sm:text-sm font-medium text-slate-700 hover:bg-slate-50 shadow-2xs transition-colors disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${
                  busyActionId === "manual" ? "animate-spin" : ""
                }`}
              />
              Re-optimize
            </button>
          )}

          <button
            type="button"
            disabled={generating}
            onClick={handleGenerateSchedule}
            className="inline-flex items-center gap-2 rounded-xl bg-[#131729] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white hover:bg-[#1e243b] shadow-sm transition-colors disabled:opacity-60"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 text-emerald-400" />
            )}
            Generate AI Schedule
          </button>
        </div>
      </div>

      {/* AI Daily Brief */}
      {aiSummary && (
        <div className="mb-6 rounded-2xl border border-indigo-200 bg-indigo-50/70 p-4 flex items-start gap-3">
          <Zap className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <p className="text-xs font-semibold uppercase tracking-wider text-indigo-700">
                AI Alignment Brief
              </p>
              {aiProvider && (
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-medium text-indigo-600 border border-indigo-200">
                  {aiProvider === "bedrock" ? "Amazon Bedrock" : "Local AI Fallback"}
                </span>
              )}
            </div>
            <p className="text-sm text-slate-800 mt-1 leading-relaxed">
              {aiSummary}
            </p>
          </div>
        </div>
      )}

      {/* Adaptive Realignment Diff Banner */}
      {lastDiff.length > 0 && (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-amber-800 mb-2">
            Realignment Changes Applied
          </p>
          <div className="grid gap-2 sm:grid-cols-2">
            {lastDiff.map((item, idx) => (
              <div
                key={`${item.title}-${idx}`}
                className="flex items-center justify-between gap-2 rounded-lg bg-white border border-amber-200/80 px-3 py-2 text-xs"
              >
                <div className="min-w-0">
                  <span className="font-semibold text-slate-900 truncate block">
                    {item.title}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    {item.reason}
                  </span>
                </div>
                <span className="font-mono text-[11px] font-medium text-amber-900 shrink-0 flex items-center gap-1">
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

      {/* Main Grid */}
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Timeline Column */}
        <div className="lg:col-span-8 space-y-4">
          {loading ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-12 flex items-center justify-center gap-3 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
              Loading daily schedule...
            </div>
          ) : (
            <ScheduleTimeline
              blocks={blocks}
              busyActionId={busyActionId}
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

        {/* Right Sidebar: Priority Queue & Realignment History */}
        <div className="lg:col-span-4 space-y-6">
          {/* Deadline Risk Alerts */}
          {unscheduledItems.some((u) => u.deadlineRisk) && (
            <div className="rounded-2xl border border-red-200 bg-red-50 p-4 space-y-2">
              <div className="flex items-center gap-2 text-red-800 font-semibold text-xs uppercase tracking-wider">
                <AlertTriangle className="h-4 w-4 text-[#ef4444]" />
                Deadline Risks Detected
              </div>
              {unscheduledItems
                .filter((u) => u.deadlineRisk)
                .map((item) => (
                  <div
                    key={item.taskId}
                    className="rounded-lg bg-white border border-red-200/80 p-2.5 text-xs"
                  >
                    <p className="font-semibold text-slate-900">{item.title}</p>
                    <p className="text-red-700 mt-0.5">{item.reason}</p>
                  </div>
                ))}
            </div>
          )}

          {/* Unscheduled / Priority Queue */}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-slate-900">
                Pending / Deferred Queue
              </h2>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                {queueTasks.length}
              </span>
            </div>

            {queueTasks.length === 0 ? (
              <p className="text-xs text-slate-500">
                All active tasks are scheduled into your timetable.
              </p>
            ) : (
              <div className="space-y-2.5">
                {queueTasks.slice(0, 6).map((task) => (
                  <div
                    key={task.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3 space-y-1"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900 leading-snug">
                        {task.title}
                      </p>
                      <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[10px] font-bold text-indigo-700 shrink-0">
                        {task.aiPriorityScore !== null
                          ? Math.round(task.aiPriorityScore)
                          : "--"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-slate-500">
                      <span className="capitalize">
                        {task.category.replace("_", " ")} ·{" "}
                        {task.estimatedMinutes}m
                      </span>
                      <span>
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
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs">
            <div className="flex items-center gap-2 mb-3">
              <History className="h-4 w-4 text-slate-500" />
              <h2 className="text-sm font-semibold text-slate-900">
                Realignment History
              </h2>
            </div>

            {logs.length === 0 ? (
              <p className="text-xs text-slate-500">
                No adaptive realignments logged for {scheduleDate}. Use Done,
                +30m, Skip, or Urgent Task to trigger realignment.
              </p>
            ) : (
              <div className="space-y-3">
                {logs.slice(0, 4).map((log) => (
                  <div
                    key={log.id}
                    className="border-l-2 border-indigo-400 pl-3 space-y-1"
                  >
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-semibold text-indigo-700 capitalize">
                        {log.triggerEvent.replace("_", " ")}
                      </span>
                      <span className="text-slate-400">
                        {new Date(log.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-700 leading-snug">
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
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 px-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-semibold text-slate-900">
              Add Urgent Task & Realign Day
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Creates the task, scores it against today&apos;s queue, and
              recalculates open focus blocks automatically.
            </p>

            <form onSubmit={handleAddUrgentTask} className="mt-4 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Task Title
                </label>
                <input
                  type="text"
                  required
                  value={urgentTitle}
                  onChange={(e) => setUrgentTitle(e.target.value)}
                  placeholder="e.g., Surprise Pop Quiz Preparation"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={urgentCategory}
                    onChange={(e) =>
                      setUrgentCategory(e.target.value as TaskCategory)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="assignment">Assignment</option>
                    <option value="exam">Exam</option>
                    <option value="academic">Academic</option>
                    <option value="group_work">Group Work</option>
                    <option value="personal">Personal</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={urgentPriority}
                    onChange={(e) =>
                      setUrgentPriority(e.target.value as TaskPriority)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="critical">Critical</option>
                    <option value="high">High</option>
                    <option value="medium">Medium</option>
                    <option value="low">Low</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Duration (minutes)
                  </label>
                  <input
                    type="number"
                    min={10}
                    max={480}
                    required
                    value={urgentMinutes}
                    onChange={(e) => setUrgentMinutes(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Deadline
                  </label>
                  <input
                    type="datetime-local"
                    required
                    value={urgentDeadline}
                    onChange={(e) => setUrgentDeadline(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setUrgentModalOpen(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyActionId === "urgent-modal"}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#131729] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1e243b] disabled:opacity-60"
                >
                  {busyActionId === "urgent-modal" && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  Add & Realign Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
