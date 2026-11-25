"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Download, Loader2, Send, Star } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import type { EvaluationResponse, RealignmentLog } from "@/lib/types";

interface AnalyticsData {
  summary: {
    totalTasks: number;
    completedTasks: number;
    delayedOrSkippedTasks: number;
    completionRate: number;
    adherenceRate: number;
    totalPlannedHours: number;
    totalCompletedHours: number;
    totalRealignments: number;
    avgEvaluation: {
      scheduleAccuracy: number;
      usability: number;
      realignmentHelpfulness: number;
    } | null;
  };
  tasksByCategory: Array<{
    category: string;
    total: number;
    completed: number;
    minutes: number;
  }>;
  dailyHours: Array<{
    date: string;
    plannedHours: number;
    completedHours: number;
  }>;
  realignmentTriggers: Array<{
    trigger: string;
    count: number;
  }>;
  evaluations: EvaluationResponse[];
  recentLogs: RealignmentLog[];
}

const CHART_COLORS = ["#ea580c", "#18181b", "#0d9488", "#d97706", "#52525b"];

function ScorePicker({
  label,
  value,
  onChange,
}: {
  label: string;
  value: number;
  onChange: (val: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-700">{label}</span>
        <span className="font-mono text-xs font-semibold text-orange-600 tabular-nums">
          {value} / 5
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`flex-1 rounded-lg border py-2 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 ${
              n <= value
                ? "border-orange-500/80 bg-orange-50 text-orange-800"
                : "border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-50 hover:text-zinc-800"
            }`}
          >
            <Star
              className={`h-3 w-3 ${
                n <= value ? "fill-orange-500 text-orange-500" : ""
              }`}
            />
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}

const emptySubscribe = () => () => {};

export default function AnalyticsPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  // Evaluation form state (Objective 06)
  const [accuracy, setAccuracy] = useState(5);
  const [usability, setUsability] = useState(4);
  const [realignmentHelp, setRealignmentHelp] = useState(5);
  const [notes, setNotes] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadAnalytics = useCallback(async () => {
    try {
      const res = await fetch("/api/analytics", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load analytics");
      const json = (await res.json()) as AnalyticsData;
      setData(json);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not load analytics"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/analytics", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load analytics");
        return res.json() as Promise<AnalyticsData>;
      })
      .then((json) => {
        if (!cancelled) setData(json);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "Could not load analytics"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmitEvaluation(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/evaluation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          scheduleAccuracyScore: accuracy,
          usabilityScore: usability,
          realignmentHelpfulness: realignmentHelp,
          notes: notes.trim() || null,
        }),
      });
      if (!res.ok) throw new Error("Failed to record evaluation");
      toast.success("Evaluation recorded");
      setNotes("");
      await loadAnalytics();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not submit evaluation"
      );
    } finally {
      setSubmitting(false);
    }
  }

  function handleExportJson() {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `alignai-evaluation-report-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success("Exported report (JSON)");
  }

  return (
    <AppShell
      title="Analytics & Evaluation"
      subtitle="Schedule adherence, workload breakdown, and usability ratings"
      headerActions={
        data ? (
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-zinc-200 bg-white px-3.5 text-xs sm:text-sm font-medium text-zinc-800 hover:bg-zinc-50 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
          >
            <Download className="h-4 w-4 text-orange-600" />
            <span className="hidden sm:inline">Export JSON</span>
            <span className="sm:hidden">Export</span>
          </button>
        ) : undefined
      }
    >
      {loading || !data ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-12 flex items-center justify-center gap-3 text-sm text-zinc-500">
          <Loader2 className="h-5 w-5 animate-spin text-orange-600" />
          Computing productivity metrics...
        </div>
      ) : (
        <div className="space-y-6">
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-zinc-200/90 bg-white p-4 sm:p-5">
              <p className="text-xs text-zinc-500">Task completion</p>
              <p className="font-mono text-2xl font-semibold text-emerald-600 mt-1 tabular-nums">
                {data.summary.completionRate}%
              </p>
              <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-emerald-500"
                  style={{ width: `${Math.min(100, data.summary.completionRate)}%` }}
                />
              </div>
              <p className="text-[11px] text-zinc-400 mt-2">
                {data.summary.completedTasks} of {data.summary.totalTasks} tasks
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200/90 bg-white p-4 sm:p-5">
              <p className="text-xs text-zinc-500">Schedule adherence</p>
              <p className="font-mono text-2xl font-semibold text-zinc-950 mt-1 tabular-nums">
                {data.summary.adherenceRate}%
              </p>
              <div className="mt-2 h-1.5 w-full rounded-full bg-zinc-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-orange-500"
                  style={{ width: `${Math.min(100, data.summary.adherenceRate)}%` }}
                />
              </div>
              <p className="font-mono text-[11px] text-zinc-400 mt-2 tabular-nums">
                {data.summary.totalCompletedHours}h /{" "}
                {data.summary.totalPlannedHours}h planned
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200/90 bg-white p-4 sm:p-5">
              <p className="text-xs text-zinc-500">Adaptive realignments</p>
              <p className="font-mono text-2xl font-semibold text-orange-600 mt-1 tabular-nums">
                {data.summary.totalRealignments}
              </p>
              <p className="text-[11px] text-zinc-400 mt-2">
                Dynamic schedule updates logged
              </p>
            </div>

            <div className="rounded-xl border border-zinc-200/90 bg-white p-4 sm:p-5">
              <p className="text-xs text-zinc-500">Avg. usability / accuracy</p>
              <p className="font-mono text-2xl font-semibold text-zinc-950 mt-1 tabular-nums">
                {data.summary.avgEvaluation
                  ? `${data.summary.avgEvaluation.usability} / ${data.summary.avgEvaluation.scheduleAccuracy}`
                  : "N/A"}
              </p>
              <p className="text-[11px] text-zinc-400 mt-2">
                Out of 5.0 ({data.evaluations.length} reviews)
              </p>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6">
              <div className="flex items-start justify-between gap-2 mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-950">
                    Planned vs. completed hours
                  </h2>
                  <p className="text-xs text-zinc-500 mt-0.5">
                    Daily focus alignment across recent days
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-zinc-500 shrink-0">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-zinc-900" />
                    Planned
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-orange-600" />
                    Completed
                  </span>
                </div>
              </div>
              <div className="h-64 w-full">
                {mounted && data.dailyHours.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.dailyHours} barGap={4}>
                      <CartesianGrid
                        strokeDasharray="3 3"
                        stroke="#e4e4e7"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: "#71717a" }}
                        axisLine={{ stroke: "#e4e4e7" }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#71717a" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 10,
                          border: "1px solid #e4e4e7",
                          fontSize: 12,
                          boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                        }}
                      />
                      <Bar
                        dataKey="plannedHours"
                        name="Planned Hours"
                        fill="#18181b"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="completedHours"
                        name="Completed Hours"
                        fill="#ea580c"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-zinc-400">
                    Generate and complete schedule blocks to populate daily
                    hours.
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6">
              <div className="mb-4">
                <h2 className="text-sm font-semibold text-zinc-950">
                  Workload by category
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Estimated focus minutes across coursework and personal tasks
                </p>
              </div>
              <div className="h-64 w-full">
                {mounted && data.tasksByCategory.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={data.tasksByCategory}
                        dataKey="minutes"
                        nameKey="category"
                        cx="50%"
                        cy="50%"
                        innerRadius={54}
                        outerRadius={88}
                        paddingAngle={3}
                        label={({ name }) =>
                          String(name).replace("_", " ")
                        }
                      >
                        {data.tasksByCategory.map((entry, index) => (
                          <Cell
                            key={entry.category}
                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          borderRadius: 10,
                          border: "1px solid #e4e4e7",
                          fontSize: 12,
                          boxShadow: "0 4px 12px rgba(0,0,0,0.06)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-zinc-400">
                    No category metrics yet.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Objective 06 System Evaluation + Audit Log */}
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <form
              onSubmit={handleSubmitEvaluation}
              className="lg:col-span-5 rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6 space-y-4"
            >
              <div>
                <h2 className="text-sm font-semibold text-zinc-950">
                  System usability & accuracy rating
                </h2>
                <p className="text-xs text-zinc-500 mt-1 leading-relaxed">
                  Record structured tester ratings for schedule fit, usability,
                  and realignment helpfulness.
                </p>
              </div>

              <ScorePicker
                label="Scheduling accuracy"
                value={accuracy}
                onChange={setAccuracy}
              />
              <ScorePicker
                label="Interface usability"
                value={usability}
                onChange={setUsability}
              />
              <ScorePicker
                label="Adaptive realignment helpfulness"
                value={realignmentHelp}
                onChange={setRealignmentHelp}
              />

              <div>
                <label
                  htmlFor="eval-notes"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Reviewer notes
                </label>
                <textarea
                  id="eval-notes"
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Observations on timetable fit, clarity of priorities, or mid-day realignment..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-1"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4 text-orange-400" />
                )}
                Submit rating
              </button>
            </form>

            <div className="lg:col-span-7 rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6 space-y-5">
              <div>
                <h2 className="text-sm font-semibold text-zinc-950 mb-3">
                  Recorded evaluations
                </h2>

                {data.evaluations.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    No evaluations recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {data.evaluations.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-lg border border-zinc-200/80 bg-zinc-50/60 p-3.5 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2 font-mono font-medium text-zinc-800 tabular-nums">
                            <span>Accuracy {ev.scheduleAccuracyScore}/5</span>
                            <span className="text-zinc-300">|</span>
                            <span>Usability {ev.usabilityScore}/5</span>
                            <span className="text-zinc-300">|</span>
                            <span>Realignment {ev.realignmentHelpfulness}/5</span>
                          </div>
                          <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                            {new Date(ev.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        {ev.notes && (
                          <p className="text-xs text-zinc-600 leading-relaxed">
                            {ev.notes}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-zinc-100">
                <h3 className="text-xs font-semibold text-zinc-700 mb-3">
                  Recent realignment events
                </h3>
                {data.recentLogs.length === 0 ? (
                  <p className="text-xs text-zinc-500">
                    No realignment events logged yet.
                  </p>
                ) : (
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {data.recentLogs.map((log) => (
                      <div
                        key={log.id}
                        className="rounded-lg border border-zinc-200/80 px-3.5 py-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between font-medium text-zinc-800">
                          <span className="capitalize text-orange-700 font-semibold">
                            {log.triggerEvent.replace("_", " ")}
                          </span>
                          <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                            {log.scheduleDate}
                          </span>
                        </div>
                        <p className="text-zinc-600 mt-1 leading-snug">
                          {log.aiSummary}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
