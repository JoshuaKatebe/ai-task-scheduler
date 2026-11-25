"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  CalendarDays,
  CheckSquare,
  Clock3,
  Cpu,
  Database,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { ReminderBell } from "@/components/reminder-bell";
import { signOutActiveUser } from "@/lib/auth-client";
import type { SystemStatus } from "@/lib/types";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Today's Schedule", icon: CalendarDays },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/availability", label: "Availability & Routine", icon: Clock3 },
  { href: "/analytics", label: "Analytics & Evaluation", icon: BarChart3 },
];

export function AppShell({
  children,
  title,
  subtitle,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [status, setStatus] = useState<SystemStatus | null>(null);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    fetch("/api/status", { cache: "no-store" })
      .then((res) => res.json())
      .then((data: SystemStatus) => setStatus(data))
      .catch(() => undefined);
  }, []);

  async function handleSignOut() {
    const mode = status?.storageMode ?? "local-fallback";
    await signOutActiveUser(mode);
    toast.success("Signed out");
    router.push("/sign-in");
    router.refresh();
  }

  return (
    <div className="min-h-screen flex bg-[#f8f9fc] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col bg-[#131729] text-slate-200 border-r border-white/10 shrink-0">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/10">
          <div className="flex items-center gap-1" aria-hidden="true">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
            <span className="h-2.5 w-2.5 rounded-full bg-[#10b981]" />
          </div>
          <div>
            <p className="text-sm font-semibold text-white leading-none">
              AlignAI
            </p>
            <p className="text-[10px] text-slate-400 mt-1">
              Student Task Scheduler
            </p>
          </div>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-indigo-500/20 text-white border border-indigo-400/30"
                    : "text-slate-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    active ? "text-indigo-400" : "text-slate-400"
                  }`}
                />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* System Mode Info & User Footer */}
        <div className="p-4 border-t border-white/10 space-y-3">
          <div className="rounded-lg bg-[#1e243b] p-3 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Database className="h-3.5 w-3.5 text-emerald-400" />
                Storage
              </span>
              <span className="font-medium text-white">
                {status?.storageMode === "neon" ? "NeonDB" : "Local Mode"}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-indigo-400" />
                AI Engine
              </span>
              <span className="font-medium text-white">
                {status?.aiMode === "bedrock" ? "Bedrock" : "Local AI"}
              </span>
            </div>
          </div>

          {status?.user && (
            <div className="flex items-center justify-between gap-2 pt-1">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  {status.user.name}
                </p>
                <p className="text-[11px] text-slate-400 truncate">
                  {status.user.regNo
                    ? `Reg: ${status.user.regNo}`
                    : status.user.email}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white transition-colors"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 bg-[#131729] text-slate-200 flex flex-col z-10">
            <div className="h-16 px-5 flex items-center justify-between border-b border-white/10">
              <span className="font-semibold text-white">AlignAI</span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      active
                        ? "bg-indigo-500/20 text-white"
                        : "text-slate-400 hover:bg-white/5 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                );
              })}
            </nav>
            <div className="p-4 border-t border-white/10">
              <button
                type="button"
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/15"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              aria-label="Toggle navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-slate-900 truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-slate-500 truncate hidden sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium border ${
                status?.storageMode === "neon"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : "bg-slate-100 text-slate-700 border-slate-200"
              }`}
            >
              <Database className="h-3 w-3" />
              {status?.storageMode === "neon" ? "NeonDB" : "Local Store"}
            </span>
            <span
              className={`hidden md:inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-medium border ${
                status?.aiMode === "bedrock"
                  ? "bg-indigo-50 text-indigo-700 border-indigo-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              <Cpu className="h-3 w-3" />
              {status?.aiMode === "bedrock" ? "Amazon Bedrock" : "Local AI"}
            </span>
            <ReminderBell />
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
