"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Clock,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
import {
  EmptyNotebookIllustration,
  HandCheckmark,
  QuillSparkIcon,
} from "@/components/paper/paper-icons";
import {
  NotebookPage,
  paperBtn,
  paperInput,
  PaperModal,
  primaryBtn,
  StampBadge,
  StickyNote,
} from "@/components/paper/paper-primitives";
import type { Task, TaskCategory, TaskPriority, TaskStatus } from "@/lib/types";

function toDatetimeLocalValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours()
  )}:${pad(d.getMinutes())}`;
}

function defaultTomorrowEvening(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  d.setHours(18, 0, 0, 0);
  return toDatetimeLocalValue(d.toISOString());
}

const STATUS_TABS: Array<{ value: string; label: string }> = [
  { value: "all", label: "All" },
  { value: "pending", label: "Pending" },
  { value: "scheduled", label: "Scheduled" },
  { value: "delayed", label: "Delayed" },
  { value: "completed", label: "Completed" },
];

const DURATION_PRESETS = [30, 45, 60, 90, 120];

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TaskCategory>("academic");
  const [userPriority, setUserPriority] = useState<TaskPriority>("high");
  const [estimatedMinutes, setEstimatedMinutes] = useState(60);
  const [deadline, setDeadline] = useState(defaultTomorrowEvening);
  const [saving, setSaving] = useState(false);

  const loadTasks = useCallback(async () => {
    try {
      const res = await fetch("/api/tasks", { cache: "no-store" });
      if (!res.ok) throw new Error("Failed to load tasks");
      const data = (await res.json()) as { tasks: Task[] };
      setTasks(data.tasks);
      setNowMs(Date.now());
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not load tasks");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/tasks", { cache: "no-store" })
      .then((res) => {
        if (!res.ok) throw new Error("Failed to load tasks");
        return res.json() as Promise<{ tasks: Task[] }>;
      })
      .then((data) => {
        if (!cancelled) setTasks(data.tasks);
      })
      .catch((err) => {
        if (!cancelled) {
          toast.error(
            err instanceof Error ? err.message : "Could not load tasks"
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

  function openCreateModal() {
    setEditingTask(null);
    setTitle("");
    setDescription("");
    setCategory("academic");
    setUserPriority("high");
    setEstimatedMinutes(60);
    setDeadline(defaultTomorrowEvening());
    setModalOpen(true);
  }

  function openEditModal(task: Task) {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description ?? "");
    setCategory(task.category);
    setUserPriority(task.userPriority);
    setEstimatedMinutes(task.estimatedMinutes);
    setDeadline(toDatetimeLocalValue(task.deadline));
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        title,
        description: description.trim() || null,
        category,
        userPriority,
        estimatedMinutes,
        deadline: new Date(deadline).toISOString(),
      };

      const res = await fetch(
        editingTask ? `/api/tasks/${editingTask.id}` : "/api/tasks",
        {
          method: editingTask ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");

      toast.success(
        editingTask
          ? "Task updated"
          : "Task created and scored by AI prioritization"
      );
      setModalOpen(false);
      await loadTasks();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save task");
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleComplete(task: Task) {
    const nextStatus: TaskStatus =
      task.status === "completed" ? "pending" : "completed";
    try {
      const res = await fetch(`/api/tasks/${task.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      if (!res.ok) throw new Error("Update failed");
      toast.success(
        nextStatus === "completed"
          ? "Task marked completed"
          : "Task moved back to pending"
      );
      await loadTasks();
    } catch {
      toast.error("Failed to update status");
    }
  }

  async function handleDelete(task: Task) {
    try {
      const res = await fetch(`/api/tasks/${task.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("Delete failed");
      toast.success("Task deleted");
      await loadTasks();
    } catch {
      toast.error("Failed to delete task");
    }
  }

  const filtered = tasks.filter((t) => {
    const matchesSearch =
      !search.trim() ||
      t.title.toLowerCase().includes(search.toLowerCase()) ||
      (t.description ?? "").toLowerCase().includes(search.toLowerCase());
    const matchesStatus = statusFilter === "all" || t.status === statusFilter;
    const matchesCat =
      categoryFilter === "all" || t.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCat;
  });

  const activeCount = tasks.filter(
    (t) => t.status !== "completed" && t.status !== "skipped"
  ).length;
  const completedCount = tasks.filter((t) => t.status === "completed").length;
  const highUrgencyCount = tasks.filter(
    (t) =>
      (t.userPriority === "critical" || t.userPriority === "high") &&
      t.status !== "completed"
  ).length;

  function countForStatus(statusVal: string) {
    if (statusVal === "all") return tasks.length;
    return tasks.filter((t) => t.status === statusVal).length;
  }

  return (
    <AppShell
      title="Tasks & Priority Queue"
      subtitle="Create, rank, and track coursework and personal deliverables"
      headerActions={
        <button
          type="button"
          onClick={openCreateModal}
          className={`${primaryBtn} h-10 text-xs sm:text-sm`}
        >
          <Plus className="h-4 w-4" />
          Add task
        </button>
      }
    >
      {/* Unified Summary Strip — Four Sticky Notes */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-7 pt-1">
        <StickyNote tone="sky" tilt={-1} className="px-4 py-3.5">
          <p className="font-hand text-base text-ink/85 leading-none">
            Total tasks
          </p>
          <p className="font-display text-2xl text-ink mt-1.5 tabular-nums">
            {tasks.length}
          </p>
        </StickyNote>
        <StickyNote tone="butter" tilt={0.8} className="px-4 py-3.5">
          <p className="font-hand text-base text-ink/85 leading-none">
            Active queue
          </p>
          <p className="font-display text-2xl text-ink mt-1.5 tabular-nums">
            {activeCount}
          </p>
        </StickyNote>
        <StickyNote tone="rose" tilt={-0.7} className="px-4 py-3.5">
          <p className="font-hand text-base text-ink/85 leading-none">
            High / critical
          </p>
          <p className="font-display text-2xl text-pen mt-1.5 tabular-nums">
            {highUrgencyCount}
          </p>
        </StickyNote>
        <StickyNote tone="mint" tilt={1} className="px-4 py-3.5">
          <p className="font-hand text-base text-ink/85 leading-none">
            Completed
          </p>
          <p className="font-display text-2xl text-ledger-green mt-1.5 tabular-nums">
            {completedCount}
          </p>
        </StickyNote>
      </div>

      {/* Filter Bar: Index Tabs + Search & Category */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
        <div
          role="tablist"
          aria-label="Filter tasks by status"
          className="inline-flex flex-wrap items-center gap-1 border border-ink/25 bg-paper-deep/90 p-1 shadow-sheet"
        >
          {STATUS_TABS.map((tab) => {
            const active = statusFilter === tab.value;
            const count = countForStatus(tab.value);
            return (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatusFilter(tab.value)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs transition-colors cursor-pointer ${
                  active
                    ? "bg-ink text-paper font-display"
                    : "text-ink-soft font-body font-medium hover:bg-paper hover:text-ink"
                }`}
              >
                {tab.label}
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? "text-sticky-butter" : "text-ink-soft/75"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative flex-1 sm:flex-initial min-w-[210px]">
            <Search className="h-4 w-4 text-ink-soft absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              aria-label="Search tasks"
              className={`${paperInput} h-10 pl-9 shadow-sheet`}
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="h-10 border border-ink/25 bg-paper px-3 text-sm text-ink shadow-sheet focus:border-pen focus:outline-none focus:ring-2 focus:ring-pen/20 cursor-pointer"
          >
            <option value="all">All categories</option>
            <option value="academic">Academic</option>
            <option value="assignment">Assignment</option>
            <option value="exam">Exam</option>
            <option value="group_work">Group work</option>
            <option value="personal">Personal</option>
          </select>
        </div>
      </div>

      {/* Task List — Ruled Exercise Book Page */}
      <NotebookPage>
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 mb-4 border-b border-rule">
          <h2 className="font-display text-lg text-ink leading-[32px]">
            Coursework &amp; Deliverables Ledger
          </h2>
          <span className="font-hand text-base text-ink-soft">
            {filtered.length} item{filtered.length === 1 ? "" : "s"} shown
          </span>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center gap-3 font-body text-sm text-ink-soft">
            <Loader2 className="h-5 w-5 animate-spin text-pen" />
            Loading tasks...
          </div>
        ) : filtered.length === 0 ? (
          <div className="border-2 border-dashed border-ink/25 bg-paper/70 px-6 py-12 text-center">
            <EmptyNotebookIllustration label="No matching tasks in notebook" />
            <p className="mt-2 font-display text-base text-ink">
              No tasks match your current filters
            </p>
            <p className="font-body text-xs text-ink-soft mt-1">
              Try clearing a filter or create a new task to populate your queue.
            </p>
            {(search || statusFilter !== "all" || categoryFilter !== "all") && (
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setStatusFilter("all");
                  setCategoryFilter("all");
                }}
                className={`mt-4 ${paperBtn} text-xs`}
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-rule/80">
            {filtered.map((task) => {
              const isCompleted = task.status === "completed";
              const deadlineMs = new Date(task.deadline).getTime();
              const isOverdue = !isCompleted && deadlineMs < nowMs;
              const isDueSoon =
                !isCompleted &&
                !isOverdue &&
                deadlineMs - nowMs < 24 * 3600 * 1000;

              return (
                <div
                  key={task.id}
                  className={`py-4 transition-colors hover:bg-paper-deep/35 px-2 -mx-2 ${
                    isCompleted ? "opacity-70" : ""
                  }`}
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <button
                        type="button"
                        onClick={() => handleToggleComplete(task)}
                        className="mt-0.5 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen"
                        aria-label={
                          isCompleted ? "Mark as pending" : "Mark as completed"
                        }
                        title={
                          isCompleted ? "Mark as pending" : "Mark as completed"
                        }
                      >
                        <HandCheckmark checked={isCompleted} />
                      </button>

                      <div className="min-w-0 space-y-1.5 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3
                            className={`font-display text-[15px] leading-snug ${
                              isCompleted
                                ? "line-through decoration-pen decoration-2 text-ink-soft"
                                : "text-ink"
                            }`}
                          >
                            {task.title}
                          </h3>

                          {task.aiPriorityScore !== null && (
                            <span className="inline-flex items-center gap-1 bg-ink px-2 py-0.5 font-mono text-[11px] font-semibold text-paper tabular-nums">
                              <QuillSparkIcon
                                className="h-3 w-3 text-paper"
                                accent="#FFE680"
                              />
                              {Math.round(task.aiPriorityScore)}
                            </span>
                          )}

                          <StampBadge
                            tone={
                              task.userPriority === "critical"
                                ? "pen"
                                : task.userPriority === "high"
                                  ? "kraft"
                                  : "ink"
                            }
                            tilt={-1}
                          >
                            {task.userPriority}
                          </StampBadge>

                          <span className="border border-ink/15 bg-paper-deep/75 px-2 py-0.5 font-body text-[11px] text-ink-soft capitalize">
                            {task.category.replace("_", " ")}
                          </span>

                          <span className="font-mono text-[11px] text-ink-soft/80 capitalize">
                            · {task.status}
                          </span>
                        </div>

                        {task.description && (
                          <p className="font-body text-xs text-ink-soft leading-relaxed max-w-[70ch]">
                            {task.description}
                          </p>
                        )}

                        {task.aiRationale && (
                          <p className="font-body text-xs text-ink bg-sticky-butter/45 border border-ink/15 px-2.5 py-1 inline-block">
                            {task.aiRationale}
                          </p>
                        )}

                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-ink-soft">
                          <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                            <Clock className="h-3.5 w-3.5 text-ink-soft/75" />
                            {task.estimatedMinutes}m
                          </span>
                          <span
                            className={`font-mono tabular-nums ${
                              isOverdue
                                ? "text-pen font-bold"
                                : isDueSoon
                                  ? "text-[#9A5B13] font-semibold"
                                  : "text-ink-soft"
                            }`}
                          >
                            {isOverdue ? "Overdue · " : "Due "}
                            {new Date(task.deadline).toLocaleString([], {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0 pl-8 sm:pl-0">
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        className="inline-flex h-8 w-8 items-center justify-center border border-ink/20 bg-paper text-ink-soft hover:bg-sticky-butter/70 hover:text-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen"
                        aria-label={`Edit ${task.title}`}
                        title="Edit task"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(task)}
                        className="inline-flex h-8 w-8 items-center justify-center border border-ink/20 bg-paper text-ink-soft hover:bg-sticky-rose/80 hover:text-pen hover:border-pen/40 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen"
                        aria-label={`Delete ${task.title}`}
                        title="Delete task"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </NotebookPage>

      {/* Create / Edit Modal — Portaled to document.body */}
      <PaperModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        titleId="task-modal-title"
        maxWidth="max-w-lg"
      >
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-rule">
          <h3 id="task-modal-title" className="font-display text-lg text-ink">
            {editingTask ? "Edit task card" : "New coursework task"}
          </h3>
          <button
            type="button"
            onClick={() => setModalOpen(false)}
            aria-label="Close modal"
            className="p-1.5 text-ink-soft hover:bg-paper-deep hover:text-ink transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="mt-4 space-y-4">
          <div>
            <label
              htmlFor="task-title"
              className="block font-display text-xs text-ink mb-1.5"
            >
              Title
            </label>
            <input
              id="task-title"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Operating Systems Lab 5 Report"
              className={paperInput}
            />
          </div>

          <div>
            <label
              htmlFor="task-desc"
              className="block font-display text-xs text-ink mb-1.5"
            >
              Description (optional)
            </label>
            <textarea
              id="task-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Notes, chapters, or deliverables..."
              className={paperInput}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="task-category"
                className="block font-display text-xs text-ink mb-1.5"
              >
                Category
              </label>
              <select
                id="task-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as TaskCategory)}
                className={paperInput}
              >
                <option value="academic">Academic</option>
                <option value="assignment">Assignment</option>
                <option value="exam">Exam</option>
                <option value="group_work">Group work</option>
                <option value="personal">Personal</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="task-priority"
                className="block font-display text-xs text-ink mb-1.5"
              >
                Priority
              </label>
              <select
                id="task-priority"
                value={userPriority}
                onChange={(e) =>
                  setUserPriority(e.target.value as TaskPriority)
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
                htmlFor="task-minutes"
                className="font-display text-xs text-ink"
              >
                Estimated duration (min)
              </label>
              <div className="flex items-center gap-1">
                {DURATION_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setEstimatedMinutes(preset)}
                    className={`px-1.5 py-0.5 font-mono text-[11px] border transition-colors cursor-pointer ${
                      estimatedMinutes === preset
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
              id="task-minutes"
              type="number"
              min={10}
              max={600}
              required
              value={estimatedMinutes}
              onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
              className={`${paperInput} font-mono`}
            />
          </div>

          <div>
            <label
              htmlFor="task-deadline"
              className="block font-display text-xs text-ink mb-1.5"
            >
              Deadline
            </label>
            <input
              id="task-deadline"
              type="datetime-local"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className={`${paperInput} font-mono`}
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-rule">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className={`${paperBtn} text-xs`}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className={`${primaryBtn} text-xs`}
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editingTask ? "Save changes" : "Create & score task"}
            </button>
          </div>
        </form>
      </PaperModal>
    </AppShell>
  );
}
