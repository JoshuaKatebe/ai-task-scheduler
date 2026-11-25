"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Bell, BellRing, Check, CheckCheck, Clock } from "lucide-react";
import { toast } from "sonner";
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

  async function handleEnableNotifications() {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setPermissionOverride(perm);
    if (perm === "granted") {
      toast.success("Desktop browser notifications enabled");
    } else if (perm === "denied") {
      toast.error("Browser notifications were blocked by your browser settings");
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
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors"
        aria-label="Open reminders"
      >
        {unreadCount > 0 ? (
          <BellRing className="h-4 w-4 text-amber-600" />
        ) : (
          <Bell className="h-4 w-4 text-slate-600" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#ef4444] px-1 text-[10px] font-bold text-white">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white shadow-xl z-50 overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3 bg-slate-50">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Reminders & Deadlines
              </h3>
              <p className="text-[11px] text-slate-500">
                {unreadCount} unread notification{unreadCount === 1 ? "" : "s"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {browserPermission === "default" && (
                <button
                  type="button"
                  onClick={handleEnableNotifications}
                  className="rounded-md border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 hover:bg-indigo-100"
                >
                  Enable Alerts
                </button>
              )}
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-slate-600 hover:bg-slate-200/70"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  Clear all
                </button>
              )}
            </div>
          </div>

          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {reminders.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                No reminders yet. Generate a daily schedule to create focus
                alerts.
              </div>
            ) : (
              reminders.map((rem) => (
                <div
                  key={rem.id}
                  className={`px-4 py-3 flex items-start gap-3 ${
                    rem.isRead ? "bg-white opacity-60" : "bg-indigo-50/40"
                  }`}
                >
                  <Clock
                    className={`h-4 w-4 shrink-0 mt-0.5 ${
                      rem.type === "deadline_approaching"
                        ? "text-[#ef4444]"
                        : "text-indigo-600"
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-slate-900 truncate">
                      {rem.title}
                    </p>
                    <p className="text-[11px] text-slate-600 mt-0.5 leading-snug">
                      {rem.message}
                    </p>
                    <p className="text-[10px] text-slate-400 mt-1">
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
                      className="rounded-md p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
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
