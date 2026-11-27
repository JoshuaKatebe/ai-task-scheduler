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
import { Download, Loader2, Send } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import {
  NotebookPage,
  paperBtn,
  paperInput,
  primaryBtn,
  Slip,
  StampBadge,
  StickyNote,
} from "@/components/paper/paper-primitives";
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

/* Paper & Ink archival chart palette */
const CHART_COLORS = ["#1E2B4A", "#C23B4A", "#2F6F4E", "#C8A87C", "#4A5775"];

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
        <span className="font-display text-xs text-ink">{label}</span>
        <span className="font-mono text-xs font-semibold text-pen tabular-nums">
          {value} / 5
        </span>
      </div>
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={`flex-1 border py-1.5 font-display text-xs transition-colors inline-flex items-center justify-center gap-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen ${
              n <= value
                ? "border-pen/60 bg-sticky-butter/85 text-ink shadow-[0_1px_0_#E6DCC0]"
                : "border-ink/20 bg-paper text-ink-soft hover:bg-paper-deep hover:text-ink"
            }`}
          >
            <span className={n <= value ? "text-pen" : "text-ink-soft/45"}>
              {n <= value ? "★" : "☆"}
            </span>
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
      subtitle="Schedule adherence ledger, workload breakdown, and usability ratings"
      headerActions={
        data ? (
          <button
            type="button"
            onClick={handleExportJson}
            className={`${paperBtn} h-10 text-xs sm:text-sm`}
          >
            <Download className="h-4 w-4 text-pen" />
            <span className="hidden sm:inline">Export JSON</span>
            <span className="sm:hidden">Export</span>
          </button>
        ) : undefined
      }
    >
      {loading || !data ? (
        <NotebookPage>
          <div className="py-12 flex items-center justify-center gap-3 font-body text-sm text-ink-soft">
            <Loader2 className="h-5 w-5 animate-spin text-pen" />
            Computing productivity ledger...
          </div>
        </NotebookPage>
      ) : (
        <div className="space-y-7">
          {/* KPI Strip — Four Pinned Post-it Notes */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
            <StickyNote tone="mint" tilt={-1} className="p-4 sm:p-5">
              <p className="font-hand text-base text-ink/85 leading-none">
                Task completion
              </p>
              <p className="font-display text-2xl text-ledger-green mt-1.5 tabular-nums">
                {data.summary.completionRate}%
              </p>
              <div className="mt-2 h-2 w-full bg-paper/75 border border-ink/20 overflow-hidden">
                <div
                  className="h-full bg-ledger-green"
                  style={{
                    width: `${Math.min(100, data.summary.completionRate)}%`,
                  }}
                />
              </div>
              <p className="font-body text-xs text-ink-soft mt-2">
                {data.summary.completedTasks} of {data.summary.totalTasks} tasks
              </p>
            </StickyNote>

            <StickyNote tone="butter" tilt={0.8} className="p-4 sm:p-5">
              <p className="font-hand text-base text-ink/85 leading-none">
                Schedule adherence
              </p>
              <p className="font-display text-2xl text-ink mt-1.5 tabular-nums">
                {data.summary.adherenceRate}%
              </p>
              <div className="mt-2 h-2 w-full bg-paper/75 border border-ink/20 overflow-hidden">
                <div
                  className="h-full bg-pen"
                  style={{
                    width: `${Math.min(100, data.summary.adherenceRate)}%`,
                  }}
                />
              </div>
              <p className="font-mono text-[11px] text-ink-soft mt-2 tabular-nums">
                {data.summary.totalCompletedHours}h /{" "}
                {data.summary.totalPlannedHours}h planned
              </p>
            </StickyNote>

            <StickyNote tone="rose" tilt={-0.7} className="p-4 sm:p-5">
              <p className="font-hand text-base text-ink/85 leading-none">
                Adaptive realignments
              </p>
              <p className="font-display text-2xl text-pen mt-1.5 tabular-nums">
                {data.summary.totalRealignments}
              </p>
              <p className="font-body text-xs text-ink-soft mt-2">
                Dynamic schedule updates logged
              </p>
            </StickyNote>

            <StickyNote tone="sky" tilt={1} className="p-4 sm:p-5">
              <p className="font-hand text-base text-ink/85 leading-none">
                Avg. usability / accuracy
              </p>
              <p className="font-display text-2xl text-ink mt-1.5 tabular-nums">
                {data.summary.avgEvaluation
                  ? `${data.summary.avgEvaluation.usability} / ${data.summary.avgEvaluation.scheduleAccuracy}`
                  : "N/A"}
              </p>
              <p className="font-body text-xs text-ink-soft mt-2">
                Out of 5.0 ({data.evaluations.length} reviews)
              </p>
            </StickyNote>
          </div>

          {/* Charts Grid — Graph-Paper Parchment Sheets with Pen Hatching */}
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="bg-paper border border-ink/20 shadow-sheet grain p-5 sm:p-6 min-w-0">
              <div className="flex flex-wrap items-start justify-between gap-2 mb-4 pb-3 border-b border-rule">
                <div>
                  <h2 className="font-display text-base text-ink">
                    Planned vs. Completed Hours
                  </h2>
                  <p className="font-body text-xs text-ink-soft mt-0.5">
                    Daily focus alignment across recent days
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-mono text-ink-soft shrink-0">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className="h-3 w-3 border border-ink bg-paper-deep"
                      style={{
                        backgroundImage:
                          "repeating-linear-gradient(45deg, transparent 0, transparent 2px, #1E2B4A 2px, #1E2B4A 3px)",
                      }}
                    />
                    Planned
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-3 w-3 bg-pen border border-ink/30" />
                    Completed
                  </span>
                </div>
              </div>
              <div className="h-64 w-full">
                {mounted && data.dailyHours.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.dailyHours} barGap={5}>
                      <CartesianGrid
                        strokeDasharray="4 3"
                        stroke="#BFD6E4"
                        vertical={false}
                      />
                      <XAxis
                        dataKey="date"
                        tick={{ fontSize: 11, fill: "#4A5775" }}
                        axisLine={{ stroke: "#1E2B4A", strokeOpacity: 0.3 }}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#4A5775" }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <Tooltip
                        contentStyle={{
                          borderRadius: 0,
                          backgroundColor: "#FBF6E9",
                          border: "1.5px dashed #1E2B4A",
                          fontSize: 12,
                          color: "#1E2B4A",
                          boxShadow:
                            "0 1px 0 #E6DCC0, 0 8px 18px -8px rgba(60,45,20,0.35)",
                        }}
                      />
                      <Bar
                        dataKey="plannedHours"
                        name="Planned Hours"
                        fill="url(#paper-hatch-ink)"
                        stroke="#1E2B4A"
                        strokeWidth={1.2}
                      />
                      <Bar
                        dataKey="completedHours"
                        name="Completed Hours"
                        fill="#C23B4A"
                        stroke="#1E2B4A"
                        strokeWidth={1}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center font-hand text-base text-ink-soft">
                    Generate and complete schedule blocks to populate daily
                    hours.
                  </div>
                )}
              </div>
            </div>

            <div className="bg-paper border border-ink/20 shadow-sheet grain p-5 sm:p-6 min-w-0">
              <div className="mb-4 pb-3 border-b border-rule">
                <h2 className="font-display text-base text-ink">
                  Workload by Category
                </h2>
                <p className="font-body text-xs text-ink-soft mt-0.5">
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
                        innerRadius={52}
                        outerRadius={86}
                        paddingAngle={3}
                        stroke="#FBF6E9"
                        strokeWidth={2}
                        label={({ name }) => String(name).replace("_", " ")}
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
                          borderRadius: 0,
                          backgroundColor: "#FBF6E9",
                          border: "1.5px dashed #1E2B4A",
                          fontSize: 12,
                          color: "#1E2B4A",
                          boxShadow:
                            "0 1px 0 #E6DCC0, 0 8px 18px -8px rgba(60,45,20,0.35)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center font-hand text-base text-ink-soft">
                    No category metrics recorded yet.
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Archival Evaluation Ledger + Rating Slip */}
          <div className="grid gap-6 lg:grid-cols-12 items-start">
            <div className="lg:col-span-5 min-w-0">
              <Slip tilt={-0.3} tape>
                <form
                  onSubmit={handleSubmitEvaluation}
                  className="space-y-4"
                >
                  <div className="pb-2.5 border-b border-rule">
                    <h2 className="font-display text-base text-ink">
                      System Usability &amp; Accuracy Rating
                    </h2>
                    <p className="font-body text-xs text-ink-soft mt-1 leading-relaxed">
                      Record structured tester ratings for schedule fit,
                      usability, and realignment helpfulness.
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
                      className="block font-display text-xs text-ink mb-1.5"
                    >
                      Reviewer notes
                    </label>
                    <textarea
                      id="eval-notes"
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Observations on timetable fit, clarity of priorities, or mid-day realignment..."
                      className={paperInput}
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className={`w-full h-10 ${primaryBtn}`}
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    Submit rating
                  </button>
                </form>
              </Slip>
            </div>

            <div className="lg:col-span-7 min-w-0">
              <NotebookPage>
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-rule">
                  <div>
                    <h2 className="font-display text-lg text-ink">
                      Verified Evaluation Ledger
                    </h2>
                    <p className="font-hand text-base text-ink-soft leading-none">
                      Student feedback &amp; adaptive realignment audit trail
                    </p>
                  </div>
                  {data.summary.avgEvaluation && (
                    <StampBadge tone="pen" tilt={1.5}>
                      ★ {data.summary.avgEvaluation.scheduleAccuracy} / 5.0
                    </StampBadge>
                  )}
                </div>

                {data.evaluations.length === 0 ? (
                  <p className="font-body text-xs text-ink-soft">
                    No evaluations recorded yet.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {data.evaluations.map((ev) => (
                      <div
                        key={ev.id}
                        className="border border-ink/20 bg-paper-deep/45 p-3.5 space-y-1.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-2 font-mono font-semibold text-ink tabular-nums">
                            <StampBadge tone="green" tilt={-0.8}>
                              Verified
                            </StampBadge>
                            <span>Acc {ev.scheduleAccuracyScore}/5</span>
                            <span className="text-ink-soft/40">|</span>
                            <span>Use {ev.usabilityScore}/5</span>
                            <span className="text-ink-soft/40">|</span>
                            <span>Realign {ev.realignmentHelpfulness}/5</span>
                          </div>
                          <span className="font-mono text-[11px] text-ink-soft tabular-nums">
                            {new Date(ev.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        {ev.notes && (
                          <p className="font-body text-xs text-ink-soft leading-relaxed">
                            “{ev.notes}”
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="pt-5 mt-5 border-t border-rule">
                  <h3 className="font-display text-sm text-ink mb-3">
                    Recent Realignment Events
                  </h3>
                  {data.recentLogs.length === 0 ? (
                    <p className="font-body text-xs text-ink-soft">
                      No realignment events logged yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                      {data.recentLogs.map((log) => (
                        <div
                          key={log.id}
                          className="border-l-2 border-pen bg-paper-deep/35 pl-3 pr-3 py-2 text-xs"
                        >
                          <div className="flex items-center justify-between font-medium text-ink">
                            <span className="font-display capitalize text-pen">
                              {log.triggerEvent.replace("_", " ")}
                            </span>
                            <span className="font-mono text-[11px] text-ink-soft tabular-nums">
                              {log.scheduleDate}
                            </span>
                          </div>
                          <p className="font-body text-ink-soft mt-1 leading-snug">
                            {log.aiSummary}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </NotebookPage>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
