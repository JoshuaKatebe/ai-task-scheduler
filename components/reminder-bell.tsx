"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Check, CheckCheck, Clock, X } from "lucide-react";
import { toast } from "sonner";
import { DeskBellIcon } from "@/components/paper/paper-icons";
import type { Reminder } from "@/lib/types";

const emptySubscribe = () => () => {};

function useInitialNotificationPermission(): NotificationPermission | "unsupported" {
  return useSyncExternalStore(
    emptySubscribe,
    () => ("Notification" in window ? Notification.permission : "unsupported"),
    () => "default"
  );
}

export function ReminderBell() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);
  const initialPermission = useInitialNotificationPermission();
  const [permissionOverride, setPermissionOverride] =
    useState<NotificationPermission | null>(null);
  const browserPermission = permissionOverride ?? initialPermission;
  const notifiedIdsRef = useRef<Set<string>>(new Set());
  const containerRef = useRef<HTMLDivElement>(null);

  const applyReminders = useCallback(
    (data: { reminders: Reminder[]; unreadCount: number }) => {
      setReminders(data.reminders);
      setUnreadCount(data.unreadCount);

      const now = Date.now();
      for (const rem of data.reminders) {
        if (rem.isRead || notifiedIdsRef.current.has(rem.id)) continue;
        const remindAtMs = new Date(rem.remindAt).getTime();
        if (
          remindAtMs <= now + 10 * 60 * 1000 &&
          remindAtMs >= now - 2 * 3600 * 1000
        ) {
          notifiedIdsRef.current.add(rem.id);
          toast.info(rem.title, {
            description: rem.message,
            duration: 6000,
          });
          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            Notification.permission === "granted"
          ) {
            new Notification(rem.title, { body: rem.message });
          }
        }
      }
    },
    []
  );

  const fetchReminders = useCallback(async () => {
    try {
      const res = await fetch("/api/reminders", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        reminders: Reminder[];
        unreadCount: number;
      };
      applyReminders(data);
    } catch {
      // Ignore transient polling failures
    }
  }, [applyReminders]);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/reminders", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { reminders: Reminder[]; unreadCount: number } | null) => {
        if (!cancelled && data) {
          applyReminders(data);
        }
      })
      .catch(() => undefined);

    const timer = setInterval(() => {
      void fetchReminders();
    }, 30000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [applyReminders, fetchReminders]);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  async function handleEnableNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setPermissionOverride(perm);
    if (perm === "granted") {
      toast.success("Desktop notifications enabled");
    } else if (perm === "denied") {
      toast.error("Browser notifications are blocked in your browser settings");
    }
  }

  async function handleMarkRead(id: string) {
    try {
      const res = await fetch(`/api/reminders/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isRead: true }),
      });
      if (res.ok) {
        await fetchReminders();
      }
    } catch {
      toast.error("Could not update reminder");
    }
  }

  async function handleMarkAllRead() {
    try {
      const res = await fetch("/api/reminders", { method: "PATCH" });
      if (res.ok) {
        await fetchReminders();
      }
    } catch {
      toast.error("Could not mark reminders as read");
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0
            ? `Reminders, ${unreadCount} unread`
            : "Open reminders"
        }
        className={`relative inline-flex h-10 w-10 items-center justify-center border transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen focus-visible:ring-offset-1 ${
          open
            ? "border-ink/40 bg-paper-deep text-ink shadow-sheet"
            : "border-ink/25 bg-paper text-ink hover:bg-paper-deep shadow-[0_1px_0_#E6DCC0]"
        }`}
      >
        <DeskBellIcon active={unreadCount > 0} className="h-5 w-5" />
        {unreadCount > 0 && (
          <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center bg-pen px-1 font-mono text-[10px] font-bold text-paper border border-paper shadow-sm -rotate-3">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div
          role="dialog"
          aria-label="Reminders and deadlines"
          className="absolute right-0 mt-2.5 w-80 sm:w-96 bg-paper border-2 border-dashed border-ink/35 shadow-sticky grain z-50 overflow-hidden"
        >
          <div className="flex items-center justify-between border-b border-ink/15 px-4 py-3 bg-paper-deep/80">
            <div>
              <h3 className="font-display text-sm text-ink">
                Desk Reminders
              </h3>
              <p className="font-hand text-sm text-ink-soft leading-none mt-0.5">
                {unreadCount === 0
                  ? "All caught up!"
                  : `${unreadCount} unread alert${unreadCount === 1 ? "" : "s"}`}
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              {browserPermission === "default" && (
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  className="border border-pen/40 bg-sticky-butter/70 px-2.5 py-1 text-xs font-medium text-ink hover:bg-sticky-butter transition-colors cursor-pointer"
                >
                  Enable alerts
                </button>
              )}
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-ink-soft hover:bg-paper hover:text-ink transition-colors cursor-pointer"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close reminders"
                className="p-1 text-ink-soft hover:bg-paper hover:text-ink transition-colors cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-rule/70">
            {reminders.length === 0 ? (
              <div className="px-6 py-8 text-center">
                <DeskBellIcon className="h-6 w-6 text-ink-soft/60 mx-auto mb-2" />
                <p className="font-display text-sm text-ink">
                  No reminders pinned
                </p>
                <p className="font-body text-xs text-ink-soft mt-1">
                  Generate a daily schedule to create focus and deadline alerts.
                </p>
              </div>
            ) : (
              reminders.map((rem) => (
                <div
                  key={rem.id}
                  className={`px-4 py-3 flex items-start gap-3 transition-colors ${
                    rem.isRead
                      ? "bg-paper opacity-60"
                      : rem.type === "deadline_approaching"
                        ? "bg-sticky-rose/35 hover:bg-sticky-rose/50"
                        : "bg-sticky-butter/35 hover:bg-sticky-butter/55"
                  }`}
                >
                  <Clock
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      rem.type === "deadline_approaching"
                        ? "text-pen"
                        : "text-ink"
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-display text-xs text-ink truncate">
                      {rem.title}
                    </p>
                    <p className="font-body text-xs text-ink-soft mt-0.5 leading-snug">
                      {rem.message}
                    </p>
                    <p className="font-mono text-[11px] text-ink-soft/80 mt-1 tabular-nums">
                      {new Date(rem.remindAt).toLocaleString([], {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  {!rem.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(rem.id)}
                      className="p-1.5 border border-ink/15 bg-paper text-ink-soft hover:bg-sticky-mint hover:text-ink transition-colors cursor-pointer"
                      aria-label="Mark reminder as read"
                      title="Mark as read"
                    >
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
