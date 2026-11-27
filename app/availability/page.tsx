"use client";

import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Loader2, Plus, Save, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import {
  NotebookPage,
  paperInput,
  penBtn,
  primaryBtn,
  Slip,
  StampBadge,
} from "@/components/paper/paper-primitives";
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
        <NotebookPage>
          <div className="py-12 flex items-center justify-center gap-3 font-body text-sm text-ink-soft">
            <Loader2 className="h-5 w-5 animate-spin text-pen" />
            Loading routine preferences...
          </div>
        </NotebookPage>
      ) : (
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Left Column: Library Slips for Preferences + New Anchor */}
          <div className="lg:col-span-5 space-y-6 min-w-0">
            <Slip tilt={-0.3} tape>
              <form onSubmit={handleSavePreferences} className="space-y-4">
                <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-rule">
                  <div>
                    <h2 className="font-display text-base text-ink">
                      Daily Active Hours
                    </h2>
                    {preferences && (
                      <p className="font-mono text-[11px] text-ink-soft mt-0.5">
                        {preferences.timezone}
                      </p>
                    )}
                  </div>
                  {windowLabel && (
                    <StampBadge tone="ink" tilt={1}>
                      {windowLabel}
                    </StampBadge>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="day-start"
                      className="block font-display text-xs text-ink mb-1.5"
                    >
                      Day start
                    </label>
                    <input
                      id="day-start"
                      type="time"
                      value={dayStartTime}
                      onChange={(e) => setDayStartTime(e.target.value)}
                      required
                      className={`${paperInput} font-mono`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="day-end"
                      className="block font-display text-xs text-ink mb-1.5"
                    >
                      Day end
                    </label>
                    <input
                      id="day-end"
                      type="time"
                      value={dayEndTime}
                      onChange={(e) => setDayEndTime(e.target.value)}
                      required
                      className={`${paperInput} font-mono`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="max-focus"
                      className="block font-display text-xs text-ink mb-1.5"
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
                      className={`${paperInput} font-mono`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="break-buffer"
                      className="block font-display text-xs text-ink mb-1.5"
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
                      className={`${paperInput} font-mono`}
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="timezone"
                    className="block font-display text-xs text-ink mb-1.5"
                  >
                    Timezone
                  </label>
                  <input
                    id="timezone"
                    type="text"
                    value={timezone}
                    onChange={(e) => setTimezone(e.target.value)}
                    required
                    className={paperInput}
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingPrefs}
                  className={`w-full h-10 ${primaryBtn}`}
                >
                  {savingPrefs ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  Save preferences
                </button>
              </form>
            </Slip>

            {/* Add Fixed Commitment Slip */}
            <Slip tilt={0.4}>
              <form onSubmit={handleCreateCommitment} className="space-y-4">
                <div className="pb-2.5 border-b border-rule">
                  <h2 className="font-display text-base text-ink">
                    Add Fixed Commitment
                  </h2>
                  <p className="font-body text-xs text-ink-soft mt-0.5">
                    Locked into your timetable so focus blocks schedule around
                    it.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="comm-title"
                    className="block font-display text-xs text-ink mb-1.5"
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
                    className={paperInput}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="comm-category"
                      className="block font-display text-xs text-ink mb-1.5"
                    >
                      Category
                    </label>
                    <select
                      id="comm-category"
                      value={category}
                      onChange={(e) =>
                        setCategory(e.target.value as CommitmentCategory)
                      }
                      className={paperInput}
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
                      className="block font-display text-xs text-ink mb-1.5"
                    >
                      Frequency
                    </label>
                    <select
                      id="comm-frequency"
                      value={isRecurring ? "recurring" : "once"}
                      onChange={(e) =>
                        setIsRecurring(e.target.value === "recurring")
                      }
                      className={paperInput}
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
                      className="block font-display text-xs text-ink mb-1.5"
                    >
                      Day of week
                    </label>
                    <select
                      id="comm-day"
                      value={dayOfWeek}
                      onChange={(e) => setDayOfWeek(Number(e.target.value))}
                      className={paperInput}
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
                      className="block font-display text-xs text-ink mb-1.5"
                    >
                      Date
                    </label>
                    <input
                      id="comm-date"
                      type="date"
                      required
                      value={specificDate}
                      onChange={(e) => setSpecificDate(e.target.value)}
                      className={`${paperInput} font-mono`}
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="comm-start"
                      className="block font-display text-xs text-ink mb-1.5"
                    >
                      Start time
                    </label>
                    <input
                      id="comm-start"
                      type="time"
                      required
                      value={startTime}
                      onChange={(e) => setStartTime(e.target.value)}
                      className={`${paperInput} font-mono`}
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="comm-end"
                      className="block font-display text-xs text-ink mb-1.5"
                    >
                      End time
                    </label>
                    <input
                      id="comm-end"
                      type="time"
                      required
                      value={endTime}
                      onChange={(e) => setEndTime(e.target.value)}
                      className={`${paperInput} font-mono`}
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={addingCommitment}
                  className={`w-full h-10 ${penBtn}`}
                >
                  {addingCommitment ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Add commitment
                </button>
              </form>
            </Slip>
          </div>

          {/* Right Column: Weekly Routine Exercise Notebook */}
          <div className="lg:col-span-7 space-y-6 min-w-0">
            <NotebookPage>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 mb-4 border-b border-rule">
                <div className="flex items-center gap-2">
                  <CalendarClock className="h-4 w-4 text-pen" />
                  <h2 className="font-display text-lg text-ink">
                    Weekly Fixed Routine
                  </h2>
                </div>

                {/* Day Filter Tabs */}
                <div className="flex flex-wrap items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setSelectedDay("all")}
                    className={`px-2.5 py-1 text-xs border transition-colors cursor-pointer ${
                      selectedDay === "all"
                        ? "bg-ink text-paper border-ink font-display"
                        : "bg-paper-deep text-ink-soft border-ink/20 hover:bg-sticky-butter/70 hover:text-ink"
                    }`}
                  >
                    All
                  </button>
                  {DAYS_OF_WEEK.map((d) => (
                    <button
                      key={d.value}
                      type="button"
                      onClick={() => setSelectedDay(d.value)}
                      className={`px-2 py-1 text-xs border transition-colors cursor-pointer ${
                        selectedDay === d.value
                          ? "bg-ink text-paper border-ink font-display"
                          : "bg-paper-deep text-ink-soft border-ink/20 hover:bg-sticky-butter/70 hover:text-ink"
                      }`}
                    >
                      {d.short}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3.5">
                {visibleDays.map((day) => (
                  <div
                    key={day.value}
                    className="border border-ink/20 bg-paper-deep/45 p-3.5"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-display text-sm text-ink">
                        {day.label}
                      </span>
                      <span className="font-mono text-[11px] text-ink-soft tabular-nums">
                        {day.items.length} block
                        {day.items.length === 1 ? "" : "s"}
                      </span>
                    </div>

                    {day.items.length === 0 ? (
                      <p className="font-hand text-base text-ink-soft">
                        Open day — fully available for study focus blocks.
                      </p>
                    ) : (
                      <div className="space-y-2">
                        {day.items.map((item) => (
                          <div
                            key={item.id}
                            className="relative overflow-hidden flex items-center justify-between gap-3 bg-paper border border-ink/20 pl-4 pr-3 py-2.5 shadow-[0_1px_0_#E6DCC0]"
                          >
                            <svg
                              aria-hidden="true"
                              focusable="false"
                              className="pointer-events-none absolute left-0 top-0 bottom-0 h-full w-1.5"
                            >
                              <rect
                                width="100%"
                                height="100%"
                                fill="url(#paper-hatch-ink)"
                              />
                            </svg>
                            <div className="flex items-center gap-3 min-w-0">
                              <span className="font-mono text-xs font-semibold text-ink tabular-nums shrink-0">
                                {item.startTime} – {item.endTime}
                              </span>
                              <div className="min-w-0">
                                <p className="font-display text-xs text-ink truncate">
                                  {item.title}
                                </p>
                                <p className="font-body text-[11px] text-ink-soft capitalize">
                                  {item.category}
                                </p>
                              </div>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleDeleteCommitment(item.id)}
                              className="inline-flex h-8 w-8 items-center justify-center text-ink-soft hover:bg-sticky-rose/80 hover:text-pen transition-colors cursor-pointer shrink-0"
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
            </NotebookPage>

            {oneOffCommitments.length > 0 && (
              <Slip tilt={-0.3}>
                <h3 className="font-display text-base text-ink mb-3 pb-2 border-b border-rule">
                  One-off Commitments
                </h3>
                <div className="space-y-2">
                  {oneOffCommitments.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-3 border border-ink/20 bg-paper-deep/40 px-3.5 py-2.5"
                    >
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 min-w-0">
                        <span className="font-mono text-xs text-ink-soft tabular-nums">
                          {item.specificDate} ({item.startTime}–{item.endTime})
                        </span>
                        <span className="font-display text-xs text-ink truncate">
                          {item.title}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteCommitment(item.id)}
                        className="inline-flex h-8 w-8 items-center justify-center text-ink-soft hover:bg-sticky-rose/80 hover:text-pen transition-colors cursor-pointer shrink-0"
                        aria-label={`Remove ${item.title}`}
                        title="Remove commitment"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </Slip>
            )}
          </div>
        </div>
      )}
    </AppShell>
  );
}
