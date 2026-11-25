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

const CHART_COLORS = ["#6366f1", "#10b981", "#f59e0b", "#ef4444", "#0ea5e9"];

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
        <span className="text-xs font-medium text-slate-700">{label}</span>
        <span className="text-xs font-semibold text-indigo-600">
          {value} / 5
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`flex-1 rounded-lg border py-1.5 text-xs font-semibold transition-colors inline-flex items-center justify-center gap-1 ${
              n <= value
                ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
            }`}
          >
            <Star
              className={`h-3 w-3 ${
                n <= value ? "fill-indigo-500 text-indigo-500" : ""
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
      toast.success("System evaluation response recorded");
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
    toast.success("Exported evaluation & productivity report");
  }

  return (
    <AppShell
      title="Analytics & System Evaluation"
      subtitle="Productivity history, schedule adherence metrics, and Objective 06 usability evaluation"
    >
      {loading || !data ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 flex items-center justify-center gap-3 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          Computing productivity metrics...
        </div>
      ) : (
        <div className="space-y-6">
          {/* Header Action */}
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 shadow-2xs"
            >
              <Download className="h-4 w-4 text-indigo-600" />
              Export Report (JSON)
            </button>
          </div>

          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Task Completion Rate</p>
              <p className="text-2xl font-semibold text-[#10b981] mt-1">
                {data.summary.completionRate}%
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {data.summary.completedTasks} of {data.summary.totalTasks} tasks
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Schedule Block Adherence</p>
              <p className="text-2xl font-semibold text-indigo-600 mt-1">
                {data.summary.adherenceRate}%
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                {data.summary.totalCompletedHours}h /{" "}
                {data.summary.totalPlannedHours}h planned
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Adaptive Realignments</p>
              <p className="text-2xl font-semibold text-amber-600 mt-1">
                {data.summary.totalRealignments}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Dynamic schedule updates logged
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-5">
              <p className="text-xs text-slate-500">Avg. Usability / Accuracy</p>
              <p className="text-2xl font-semibold text-slate-900 mt-1">
                {data.summary.avgEvaluation
                  ? `${data.summary.avgEvaluation.usability} / ${data.summary.avgEvaluation.scheduleAccuracy}`
                  : "N/A"}
              </p>
              <p className="text-[11px] text-slate-400 mt-1">
                Out of 5.0 ({data.evaluations.length} reviews)
              </p>
            </div>
          </div>

          {/* Charts Grid */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <h2 className="text-sm font-semibold text-slate-900 mb-1">
                Daily Planned vs. Completed Hours
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Tracks scheduled workload alignment across recent days
              </p>
              <div className="h-64 w-full">
                {mounted && data.dailyHours.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.dailyHours}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                      <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar
                        dataKey="plannedHours"
                        name="Planned Hours"
                        fill="#6366f1"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="completedHours"
                        name="Completed Hours"
                        fill="#10b981"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    Generate and complete schedule blocks to populate daily
                    hours chart.
                  </div>
                )}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <h2 className="text-sm font-semibold text-slate-900 mb-1">
                Workload Distribution by Category
              </h2>
              <p className="text-xs text-slate-500 mb-4">
                Estimated focus minutes across academic and personal commitments
              </p>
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
                        innerRadius={52}
                        outerRadius={88}
                        paddingAngle={3}
                        label={({ name }) => String(name)}
                      >
                        {data.tasksByCategory.map((entry, index) => (
                          <Cell
                            key={entry.category}
                            fill={CHART_COLORS[index % CHART_COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-xs text-slate-400">
                    No category metrics yet.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Objective 06 System Evaluation + Logs */}
          <div className="grid gap-6 lg:grid-cols-12">
            <form
              onSubmit={handleSubmitEvaluation}
              className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4"
            >
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  System Usability & Accuracy Evaluation
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  Capture structured tester ratings for scheduling accuracy,
                  usability, and adaptive realignment effectiveness (Objective
                  06).
                </p>
              </div>

              <ScorePicker
                label="Scheduling Accuracy"
                value={accuracy}
                onChange={setAccuracy}
              />
              <ScorePicker
                label="Interface Usability"
                value={usability}
                onChange={setUsability}
              />
              <ScorePicker
                label="Adaptive Realignment Helpfulness"
                value={realignmentHelp}
                onChange={setRealignmentHelp}
              />

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Reviewer Notes / Observations
                </label>
                <textarea
                  rows={3}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Observations on timetable fit, clarity of priorities, or mid-day realignment..."
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#131729] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1e243b] disabled:opacity-60"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
                Submit Evaluation Rating
              </button>
            </form>

            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4">
              <h2 className="text-base font-semibold text-slate-900">
                Recorded Evaluations & Realignment Audit
              </h2>

              <div className="space-y-3">
                {data.evaluations.map((ev) => (
                  <div
                    key={ev.id}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3.5 space-y-1.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex flex-wrap items-center gap-2 font-semibold text-slate-800">
                        <span>Accuracy: {ev.scheduleAccuracyScore}/5</span>
                        <span>·</span>
                        <span>Usability: {ev.usabilityScore}/5</span>
                        <span>·</span>
                        <span>Realignment: {ev.realignmentHelpfulness}/5</span>
                      </div>
                      <span className="text-[11px] text-slate-400">
                        {new Date(ev.createdAt).toLocaleDateString()}
                      </span>
                    </div>
                    {ev.notes && (
                      <p className="text-xs text-slate-600">{ev.notes}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="pt-2 border-t border-slate-100">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">
                  Recent Realignment Events
                </h3>
                <div className="space-y-2 max-h-56 overflow-y-auto">
                  {data.recentLogs.map((log) => (
                    <div
                      key={log.id}
                      className="rounded-lg border border-slate-200 px-3 py-2 text-xs"
                    >
                      <div className="flex items-center justify-between font-medium text-slate-800">
                        <span className="capitalize text-indigo-700">
                          {log.triggerEvent.replace("_", " ")}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          {log.scheduleDate}
                        </span>
                      </div>
                      <p className="text-slate-600 mt-0.5">{log.aiSummary}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
