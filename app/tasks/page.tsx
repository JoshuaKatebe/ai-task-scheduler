"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Clock,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { AppShell } from "@/components/app-shell";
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

  useEffect(() => {
    if (!modalOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setModalOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [modalOpen]);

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
          className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-zinc-900 px-3.5 sm:px-4 text-xs sm:text-sm font-medium text-white hover:bg-zinc-800 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 focus-visible:ring-offset-1"
        >
          <Plus className="h-4 w-4 text-orange-400" />
          Add task
        </button>
      }
    >
      {/* Unified Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
        <div className="rounded-xl border border-zinc-200/90 bg-white px-4 py-3.5">
          <p className="text-xs text-zinc-500">Total tasks</p>
          <p className="font-mono text-2xl font-semibold text-zinc-950 mt-1 tabular-nums">
            {tasks.length}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200/90 bg-white px-4 py-3.5">
          <p className="text-xs text-zinc-500">Active queue</p>
          <p className="font-mono text-2xl font-semibold text-orange-600 mt-1 tabular-nums">
            {activeCount}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200/90 bg-white px-4 py-3.5">
          <p className="text-xs text-zinc-500">High / critical</p>
          <p className="font-mono text-2xl font-semibold text-red-600 mt-1 tabular-nums">
            {highUrgencyCount}
          </p>
        </div>
        <div className="rounded-xl border border-zinc-200/90 bg-white px-4 py-3.5">
          <p className="text-xs text-zinc-500">Completed</p>
          <p className="font-mono text-2xl font-semibold text-emerald-600 mt-1 tabular-nums">
            {completedCount}
          </p>
        </div>
      </div>

      {/* Filter Bar: Status Tabs + Search & Category */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-5">
        <div
          role="tablist"
          aria-label="Filter tasks by status"
          className="inline-flex flex-wrap items-center gap-1 rounded-lg border border-zinc-200/90 bg-white p-1"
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
                className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? "bg-zinc-900 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
                }`}
              >
                {tab.label}
                <span
                  className={`font-mono text-[11px] tabular-nums ${
                    active ? "text-zinc-300" : "text-zinc-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:flex-initial min-w-[200px]">
            <Search className="h-4 w-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              aria-label="Search tasks"
              className="w-full h-10 rounded-lg border border-zinc-200 bg-white pl-9 pr-3 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label="Filter by category"
            className="h-10 rounded-lg border border-zinc-200 bg-white px-3 text-sm text-zinc-700 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20 cursor-pointer"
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

      {/* Task List */}
      {loading ? (
        <div className="rounded-xl border border-zinc-200 bg-white p-12 flex items-center justify-center gap-3 text-sm text-zinc-500">
          <Loader2 className="h-5 w-5 animate-spin text-orange-600" />
          Loading tasks...
        </div>
      ) : filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-zinc-300 bg-white px-6 py-12 text-center">
          <p className="text-sm font-semibold text-zinc-800">
            No tasks match your current filters
          </p>
          <p className="text-xs text-zinc-500 mt-1">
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
              className="mt-4 inline-flex items-center rounded-lg border border-zinc-200 bg-white px-3 py-1.5 text-xs font-medium text-zinc-700 hover:bg-zinc-50 cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>
      ) : (
        <div className="rounded-xl border border-zinc-200/90 bg-white divide-y divide-zinc-100 overflow-hidden">
          {filtered.map((task) => {
            const isCompleted = task.status === "completed";
            const deadlineMs = new Date(task.deadline).getTime();
            const isOverdue = !isCompleted && deadlineMs < nowMs;
            const isDueSoon =
              !isCompleted && !isOverdue && deadlineMs - nowMs < 24 * 3600 * 1000;

            return (
              <div
                key={task.id}
                className={`px-4 sm:px-5 py-4 transition-colors hover:bg-zinc-50/70 ${
                  isCompleted ? "opacity-65" : ""
                }`}
              >
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <button
                      type="button"
                      onClick={() => handleToggleComplete(task)}
                      className="mt-0.5 text-zinc-400 hover:text-emerald-600 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 rounded-full"
                      aria-label={
                        isCompleted ? "Mark as pending" : "Mark as completed"
                      }
                      title={
                        isCompleted ? "Mark as pending" : "Mark as completed"
                      }
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                      ) : (
                        <Circle className="h-5 w-5" />
                      )}
                    </button>

                    <div className="min-w-0 space-y-1.5 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3
                          className={`text-sm font-semibold leading-snug ${
                            isCompleted
                              ? "line-through text-zinc-500"
                              : "text-zinc-950"
                          }`}
                        >
                          {task.title}
                        </h3>

                        {task.aiPriorityScore !== null && (
                          <span className="inline-flex items-center gap-1 rounded-md bg-zinc-900 px-2 py-0.5 font-mono text-[11px] font-medium text-white tabular-nums">
                            <Sparkles className="h-3 w-3 text-orange-400" />
                            {Math.round(task.aiPriorityScore)}
                          </span>
                        )}

                        <span
                          className={`rounded-md border px-2 py-0.5 text-[11px] font-medium capitalize ${
                            task.userPriority === "critical"
                              ? "bg-red-50 text-red-700 border-red-200/80"
                              : task.userPriority === "high"
                                ? "bg-amber-50 text-amber-800 border-amber-200/80"
                                : "bg-zinc-100 text-zinc-700 border-zinc-200/80"
                          }`}
                        >
                          {task.userPriority}
                        </span>

                        <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] font-medium text-zinc-600 capitalize">
                          {task.category.replace("_", " ")}
                        </span>

                        <span className="rounded-md bg-zinc-100 px-2 py-0.5 text-[11px] text-zinc-500 capitalize">
                          {task.status}
                        </span>
                      </div>

                      {task.description && (
                        <p className="text-xs text-zinc-600 leading-relaxed max-w-[70ch]">
                          {task.description}
                        </p>
                      )}

                      {task.aiRationale && (
                        <p className="text-xs text-zinc-600 bg-orange-50/60 border border-orange-200/60 rounded-md px-2.5 py-1 inline-block">
                          {task.aiRationale}
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-0.5 text-xs text-zinc-500">
                        <span className="inline-flex items-center gap-1 font-mono tabular-nums">
                          <Clock className="h-3.5 w-3.5 text-zinc-400" />
                          {task.estimatedMinutes}m
                        </span>
                        <span
                          className={`font-mono tabular-nums ${
                            isOverdue
                              ? "text-red-600 font-medium"
                              : isDueSoon
                                ? "text-amber-700 font-medium"
                                : "text-zinc-500"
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
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
                      aria-label={`Edit ${task.title}`}
                      title="Edit task"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(task)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 bg-white text-zinc-500 hover:bg-red-50 hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600"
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

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/50 backdrop-blur-[2px] px-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="task-modal-title"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModalOpen(false);
          }}
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-zinc-200">
            <div className="flex items-center justify-between gap-3">
              <h3
                id="task-modal-title"
                className="text-base font-semibold text-zinc-950"
              >
                {editingTask ? "Edit task" : "Add new task"}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-5 space-y-4">
              <div>
                <label
                  htmlFor="task-title"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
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
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="task-desc"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Description (optional)
                </label>
                <textarea
                  id="task-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Notes, chapters, or deliverables..."
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="task-category"
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Category
                  </label>
                  <select
                    id="task-category"
                    value={category}
                    onChange={(e) =>
                      setCategory(e.target.value as TaskCategory)
                    }
                    className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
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
                    className="block text-xs font-medium text-zinc-700 mb-1.5"
                  >
                    Priority
                  </label>
                  <select
                    id="task-priority"
                    value={userPriority}
                    onChange={(e) =>
                      setUserPriority(e.target.value as TaskPriority)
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
                    htmlFor="task-minutes"
                    className="text-xs font-medium text-zinc-700"
                  >
                    Estimated duration (min)
                  </label>
                  <div className="flex items-center gap-1">
                    {DURATION_PRESETS.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setEstimatedMinutes(preset)}
                        className={`rounded px-1.5 py-0.5 font-mono text-[11px] transition-colors cursor-pointer ${
                          estimatedMinutes === preset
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
                  id="task-minutes"
                  type="number"
                  min={10}
                  max={600}
                  required
                  value={estimatedMinutes}
                  onChange={(e) => setEstimatedMinutes(Number(e.target.value))}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div>
                <label
                  htmlFor="task-deadline"
                  className="block text-xs font-medium text-zinc-700 mb-1.5"
                >
                  Deadline
                </label>
                <input
                  id="task-deadline"
                  type="datetime-local"
                  required
                  value={deadline}
                  onChange={(e) => setDeadline(e.target.value)}
                  className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2 border-t border-zinc-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-zinc-200 bg-white px-4 py-2 text-xs font-medium text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-4 py-2 text-xs font-semibold text-white hover:bg-zinc-800 transition-colors cursor-pointer disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {editingTask ? "Save changes" : "Create & score task"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
