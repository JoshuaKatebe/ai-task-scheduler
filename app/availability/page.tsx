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
  { value: 1, short: "Mon", label: "Monday" },
  { value: 2, short: "Tue", label: "Tuesday" },
  { value: 3, short: "Wed", label: "Wednesday" },
  { value: 4, short: "Thu", label: "Thursday" },
  { value: 5, short: "Fri", label: "Friday" },
  { value: 6, short: "Sat", label: "Saturday" },
  { value: 0, short: "Sun", label: "Sunday" },
];

function computeWindowLabel(start: string, end: string): string {
  const [sh, sm] = start.split(":").map(Number);
  const [eh, em] = end.split(":").map(Number);
  if ([sh, sm, eh, em].some(Number.isNaN)) return "";
  const mins = eh * 60 + em - (sh * 60 + sm);
  if (mins <= 0) return "";
  const h = Math.floor(mins / 60);
  const rem = mins % 60;
  return rem === 0 ? `${h}h window` : `${h}h ${rem}m window`;
}

export default function AvailabilityPage() {
  const [preferences, setPreferences] = useState<UserPreferences | null>(null);
  const [commitments, setCommitments] = useState<FixedCommitment[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [addingCommitment, setAddingCommitment] = useState(false);
  const [selectedDay, setSelectedDay] = useState<number | "all">("all");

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
    (
      prefData: { preferences: UserPreferences },
      commData: { commitments: FixedCommitment[] }
    ) => {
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
      toast.success("Availability preferences saved");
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
  const visibleDays =
    selectedDay === "all"
      ? recurringByDay
      : recurringByDay.filter((d) => d.value === selectedDay);
  const oneOffCommitments = commitments.filter((c) => !c.isRecurring);
  const windowLabel = computeWindowLabel(dayStartTime, dayEndTime);

  return (
    <AppShell
      title="Availability & Fixed Routine"
      subtitle="Set your active study hours and non-negotiable lectures, labs, and commitments"
    >
      {loading ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-12 flex items-center justify-center gap-3 text-sm text-zinc-500">
          <Loader2 className="h-5 w-5 animate-spin text-orange-600" />
          Loading routine preferences...
        </div>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left Column: Preferences + Add Commitment */}
          <div className="lg:col-span-5 space-y-5">
            <form
              onSubmit={handleSavePreferences}
              className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-semibold text-zinc-950">
                    Daily active hours
                  </h2>
                  {preferences && (
                    <p className="text-xs text-zinc-500 mt-0.5">
                      {preferences.timezone}
                    </p>
                  )}
                </div>
                {windowLabel && (
                  <span className="rounded-md bg-zinc-100 px-2.5 py-1 font-mono text-[11px] font-medium text-zinc-700 tabular-nums">
                    {windowLabel}
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="day-start"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Day start
                  </label>
                  <input
                    id="day-start"
                    type="time"
                    value={dayStartTime}
                    onChange={(e) => setDayStartTime(e.target.value)}
                    required
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="day-end"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Day end
                  </label>
                  <input
                    id="day-end"
                    type="time"
                    value={dayEndTime}
                    onChange={(e) => setDayEndTime(e.target.value)}
                    required
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="max-focus"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Max focus block (min)
                  </label>
                  <input
                    id="max-focus"
                    type="number"
                    min={20}
                    max={240}
                    value={maxFocusBlockMinutes}
                    onChange={(e) =>
                      setMaxFocusBlockMinutes(Number(e.target.value))
                    }
                    required
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="break-buffer"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Break buffer (min)
                  </label>
                  <input
                    id="break-buffer"
                    type="number"
                    min={0}
                    max={60}
                    value={defaultBreakMinutes}
                    onChange={(e) =>
                      setDefaultBreakMinutes(Number(e.target.value))
                    }
                    required
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="timezone"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Timezone
                </label>
                <input
                  id="timezone"
                  type="text"
                  value={timezone}
                  onChange={(e) => setTimezone(e.target.value)}
                  required
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <button
                type="submit"
                disabled={savingPrefs}
                className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-zinc-900 px-4 text-sm font-medium text-white hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-1"
              >
                {savingPrefs ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 text-orange-400" />
                )}
                Save preferences
              </button>
            </form>

            {/* Add Fixed Commitment */}
            <form
              onSubmit={handleCreateCommitment}
              className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6 space-y-4"
            >
              <div>
                <h2 className="text-sm font-semibold text-zinc-950">
                  Add fixed commitment
                </h2>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Locked into your timetable so focus blocks schedule around it.
                </p>
              </div>

              <div>
                <label
                  htmlFor="comm-title"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Activity name
                </label>
                <input
                  id="comm-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., CS410 AI Lecture or Lab Session"
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="comm-category"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Category
                  </label>
                  <select
                    id="comm-category"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as CommitmentCategory)
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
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
                  <label
                    htmlFor="comm-frequency"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Frequency
                  </label>
                  <select
                    id="comm-frequency"
                    value={isRecurring ? "recurring" : "once"}
                    onChange={(e) =>
                      setIsRecurring(e.target.value === "recurring")
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  >
                    <option value="recurring">Weekly recurring</option>
                    <option value="once">One-off date</option>
                  </select>
                </div>
              </div>

              {isRecurring ? (
                <div>
                  <label
                    htmlFor="comm-day"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Day of week
                  </label>
                  <select
                    id="comm-day"
                    value={dayOfWeek}
                    onChange={(e) => setDayOfWeek(Number(e.target.value))}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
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
                  <label
                    htmlFor="comm-date"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Date
                  </label>
                  <input
                    id="comm-date"
                    type="date"
                    required
                    value={specificDate}
                    onChange={(e) => setSpecificDate(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="comm-start"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Start time
                  </label>
                  <input
                    id="comm-start"
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
                <div>
                  <label
                    htmlFor="comm-end"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    End time
                  </label>
                  <input
                    id="comm-end"
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 font-mono text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={addingCommitment}
                className="w-full inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-orange-600 px-4 text-sm font-medium text-white hover:bg-orange-700 transition-colors cursor-pointer disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-1"
              >
                {addingCommitment ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
                Add commitment
              </button>
            </form>
          </div>

          {/* Right Column: Weekly Routine */}
          <div className="lg:col-span-7 space-y-5">
            <div className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-orange-600" />
                  <h2 className="text-sm font-semibold text-zinc-950">
                    Weekly fixed routine
                  </h2>
                </div>

                {/* Day Filter Strip */}
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedDay("all")}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                      selectedDay === "all"
                        ? "bg-zinc-900 text-white"
                        : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                    }`}
                  >
                    All
                  </button>
                  {DAYS_OF_WEEK.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setSelectedDay(d.value)}
                      className={`rounded-md px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
                        selectedDay === d.value
                          ? "bg-zinc-900 text-white"
                          : "bg-zinc-100 text-zinc-600 hover:bg-zinc-200"
                      }`}
                    >
                      {d.short}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                {visibleDays.map((day) => (
                  <div
                    key={day.value}
                    className="rounded-lg border border-zinc-200/80 bg-zinc-50/50 p-3.5"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-xs font-semibold text-zinc-800">
                        {day.label}
                      </span>
                      <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                        {day.items.length} block
                        {day.items.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    {day.items.length === 0 ? (
                      <p className="text-xs text-zinc-400">
                        Open day — fully available for focus blocks.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {day.items.map((item) => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 rounded-lg bg-white border border-zinc-200/90 px-3 py-2.5"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-mono text-xs font-semibold text-zinc-700 tabular-nums shrink-0">
                                {item.startTime} – {item.endTime}
                              </span>
                              <div className="min-w-0">
                                <p className="text-xs font-semibold text-zinc-900 truncate">
                                  {item.title}
                                </p>
                                <p className="text-[11px] text-zinc-500 capitalize">
                                  {item.category}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteCommitment(item.id)}
                              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer shrink-0"
                              aria-label={`Remove ${item.title}`}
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
              <div className="rounded-xl border border-zinc-200/90 bg-white p-5 sm:p-6">
                <h3 className="text-sm font-semibold text-zinc-950 mb-3">
                  One-off commitments
                </h3>
                <div className="space-y-2">
                  {oneOffCommitments.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200/90 px-3.5 py-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 min-w-0">
                        <span className="font-mono text-xs text-zinc-500 tabular-nums">
                          {item.specificDate} ({item.startTime}–{item.endTime})
                        </span>
                        <span className="text-xs font-semibold text-zinc-900 truncate">
                          {item.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCommitment(item.id)}
                        className="inline-flex h-8 w-8 items-center justify-center rounded-md text-zinc-400 hover:bg-red-50 hover:text-red-600 transition-colors cursor-pointer shrink-0"
                        aria-label={`Remove ${item.title}`}
                        title="Remove commitment"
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
