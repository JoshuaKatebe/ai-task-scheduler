"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarClock,
  Loader2,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import type {
  CommitmentCategory,
  FixedCommitment,
  UserPreferences,
} from "@/lib/types";

const DAYS_OF_WEEK = [
  { value: 0, label: "Sunday" },
  { value: 1, label: "Monday" },
  { value: 2, label: "Tuesday" },
  { value: 3, label: "Wednesday" },
  { value: 4, label: "Thursday" },
  { value: 5, label: "Friday" },
  { value: 6, label: "Saturday" },
];

export default function AvailabilityPage() {
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [commitments, setCommitments] = useState<FixedCommitment[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [addingCommitment, setAddingCommitment] = useState(false);

  // Preferences form fields
  const [dayStartTime, setDayStartTime] = useState("07:30");
  const [dayEndTime, setDayEndTime] = useState("22:00");
  const [defaultBreakMinutes, setDefaultBreakMinutes] = useState(15);
  const [maxFocusBlockMinutes, setMaxFocusBlockMinutes] = useState(90);
  const [timezone, setTimezone] = useState("Africa/Lusaka");

  // New commitment form fields
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<CommitmentCategory>("lecture");
  const [isRecurring, setIsRecurring] = useState(true);
  const [dayOfWeek, setDayOfWeek] = useState(1);
  const [specificDate, setSpecificDate] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      "0"
    )}-${String(now.getDate()).padStart(2, "0")}`;
  });
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("10:30");

  const applyRoutineData = useCallback(
    (prefData: { preferences: UserPreferences }, commData: { commitments: FixedCommitment[] }) => {
      setPreferences(prefData.preferences);
      setDayStartTime(prefData.preferences.dayStartTime);
      setDayEndTime(prefData.preferences.dayEndTime);
      setDefaultBreakMinutes(prefData.preferences.defaultBreakMinutes);
      setMaxFocusBlockMinutes(prefData.preferences.maxFocusBlockMinutes);
      setTimezone(prefData.preferences.timezone);
      setCommitments(commData.commitments);
    },
    []
  );

  const loadData = useCallback(async () => {
    try {
      const [prefRes, commRes] = await Promise.all([
        fetch("/api/preferences", { cache: "no-store" }),
        fetch("/api/commitments", { cache: "no-store" }),
      ]);
      if (!prefRes.ok || !commRes.ok) {
        throw new Error("Failed to load routine data");
      }
      const prefData = (await prefRes.json()) as {
        preferences: UserPreferences;
      };
      const commData = (await commRes.json()) as {
        commitments: FixedCommitment[];
      };
      applyRoutineData(prefData, commData);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not load availability"
      );
    } finally {
      setLoading(false);
    }
  }, [applyRoutineData]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      fetch("/api/preferences", { cache: "no-store" }),
      fetch("/api/commitments", { cache: "no-store" }),
    ])
      .then(async ([prefRes, commRes]) => {
        if (!prefRes.ok || !commRes.ok) {
          throw new Error("Failed to load routine data");
        }
        const prefData = (await prefRes.json()) as {
          preferences: UserPreferences;
        };
        const commData = (await commRes.json()) as {
          commitments: FixedCommitment[];
        };
        if (!cancelled) {
          applyRoutineData(prefData, commData);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "Could not load availability"
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [applyRoutineData]);

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const res = await fetch("/api/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          dayStartTime,
          dayEndTime,
          defaultBreakMinutes,
          maxFocusBlockMinutes,
          timezone,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setPreferences(data.preferences);
      toast.success("Daily availability and focus preferences saved");
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not save preferences"
      );
    } finally {
      setSavingPrefs(false);
    }
  }

  async function handleCreateCommitment(e: React.FormEvent) {
    e.preventDefault();
    setAddingCommitment(true);
    try {
      const res = await fetch("/api/commitments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          category,
          isRecurring,
          dayOfWeek: isRecurring ? dayOfWeek : null,
          specificDate: isRecurring ? null : specificDate,
          startTime,
          endTime,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Create failed");
      toast.success("Fixed commitment added");
      setTitle("");
      await loadData();
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Could not add commitment"
      );
    } finally {
      setAddingCommitment(false);
    }
  }

  async function handleDeleteCommitment(id: string) {
    try {
      const res = await fetch(`/api/commitments/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Commitment removed");
      await loadData();
    } catch {
      toast.error("Failed to remove commitment");
    }
  }

  const recurringByDay = DAYS_OF_WEEK.map((day) => ({
    ...day,
    items: commitments.filter(
      (c) => c.isRecurring && c.dayOfWeek === day.value
    ),
  }));
  const oneOffCommitments = commitments.filter((c) => !c.isRecurring);

  return (
    <AppShell
      title="Availability & Fixed Routine"
      subtitle="Define your active study window and non-negotiable lectures, labs, and personal commitments"
    >
      {loading ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 flex items-center justify-center gap-3 text-sm text-slate-500">
          <Loader2 className="h-5 w-5 animate-spin text-indigo-600" />
          Loading routine preferences...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Left Column: Preferences + Add Commitment */}
          <div className="lg:col-span-5 space-y-6">
            <form
              onSubmit={handleSavePreferences}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-slate-900">
                  Daily Active Hours
                </h2>
                {preferences && (
                  <span className="text-[11px] text-slate-400">
                    {preferences.timezone}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Day Start
                  </label>
                  <input
                    type="time"
                    value={dayStartTime}
                    onChange={(e) => setDayStartTime(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Day End
                  </label>
                  <input
                    type="time"
                    value={dayEndTime}
                    onChange={(e) => setDayEndTime(e.target.value)}
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Max Focus Block (min)
                  </label>
                  <input
                    type="number"
                    min={20}
                    max={240}
                    value={maxFocusBlockMinutes}
                    onChange={(e) =>
                      setMaxFocusBlockMinutes(Number(e.target.value))
                    }
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Break Buffer (min)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={60}
                    value={defaultBreakMinutes}
                    onChange={(e) =>
                      setDefaultBreakMinutes(Number(e.target.value))
                    }
                    required
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Timezone
                </label>
                <input
                  type="text"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  required
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingPrefs}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#131729] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1e243b] disabled:opacity-60"
              >
                {savingPrefs ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                Save Availability Preferences
              </button>
            </form>

            {/* Add Fixed Commitment */}
            <form
              onSubmit={handleCreateCommitment}
              className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs space-y-4"
            >
              <h2 className="text-base font-semibold text-slate-900">
                Add Fixed Commitment
              </h2>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Activity Name
                </label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., CS410 AI Lecture or Church Service"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Category
                  </label>
                  <select
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as CommitmentCategory)
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="lecture">Lecture</option>
                    <option value="lab">Lab</option>
                    <option value="church">Church</option>
                    <option value="club">Club / Society</option>
                    <option value="personal">Personal</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Frequency
                  </label>
                  <select
                    value={isRecurring ? "recurring" : "once"}
                    onChange={(e) =>
                      setIsRecurring(e.target.value === "recurring")
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="recurring">Weekly Recurring</option>
                    <option value="once">One-Off Date</option>
                  </select>
                </div>
              </div>

              {isRecurring ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Day of Week
                  </label>
                  <select
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  >
                    {DAYS_OF_WEEK.map((d) => (
                      <option key={d.value} value={d.value}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={specificDate}
                    onChange={(e) => setSpecificDate(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Start Time
                  </label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    End Time
                  </label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={addingCommitment}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
              >
                {addingCommitment ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Add Fixed Commitment
              </button>
            </form>
          </div>

          {/* Right Column: Weekly Routine Grid */}
          <div className="lg:col-span-7 space-y-6">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
              <div className="flex items-center gap-2 mb-4">
                <CalendarClock className="h-5 w-5 text-indigo-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  Weekly Fixed Routine
                </h2>
              </div>

              <div className="space-y-4">
                {recurringByDay.map((day) => (
                  <div
                    key={day.value}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-3.5"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                        {day.label}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {day.items.length} block
                        {day.items.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    {day.items.length === 0 ? (
                      <p className="text-xs text-slate-400">
                        No fixed commitments — full day available for tasks.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {day.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 rounded-lg bg-white border border-slate-200 px-3 py-2"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-mono text-xs font-semibold text-slate-700 shrink-0">
                                {item.startTime} - {item.endTime}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-slate-900 truncate">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-slate-500 capitalize">
                                  {item.category}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteCommitment(item.id)}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                              title="Remove commitment"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {oneOffCommitments.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs">
                <h3 className="text-sm font-semibold text-slate-900 mb-3">
                  One-Off Commitments
                </h3>
                <div className="space-y-2">
                  {oneOffCommitments.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2"
                    >
                      <div className="flex items-center gap-3">
                        <span className="font-mono text-xs text-slate-600">
                          {item.specificDate} ({item.startTime}-{item.endTime})
                        </span>
                        <span className="text-xs font-semibold text-slate-900">
                          {item.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCommitment(item.id)}
                        className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
