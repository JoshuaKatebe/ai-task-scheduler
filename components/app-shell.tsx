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
import { AlignLogoMark } from "@/components/home/svg-marks";
import { ReminderBell } from "@/components/reminder-bell";
import { signOutActiveUser } from "@/lib/auth-client";
import type { SystemStatus } from "@/lib/types";

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Today's Schedule",
    description: "Timeline & realignment",
    icon: CalendarDays,
  },
  {
    href: "/tasks",
    label: "Tasks",
    description: "Priority queue",
    icon: CheckSquare,
  },
  {
    href: "/availability",
    label: "Availability",
    description: "Hours & fixed routine",
    icon: Clock3,
  },
  {
    href: "/analytics",
    label: "Analytics",
    description: "Adherence & evaluation",
    icon: BarChart3,
  },
];

function getInitials(name?: string | null): string {
  if (!name) return "ST";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0] ?? ""}${parts[parts.length - 1][0] ?? ""}`.toUpperCase();
}

export function AppShell({
  children,
  title,
  subtitle,
  headerActions,
}: {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  headerActions?: React.ReactNode;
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

  useEffect(() => {
    if (!mobileOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setMobileOpen(false);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  async function handleSignOut() {
    const mode = status?.storageMode ?? "local-fallback";
    await signOutActiveUser(mode);
    toast.success("Signed out");
    router.push("/sign-in");
    router.refresh();
  }

  const sidebarContent = (isMobile = false) => (
    <>
      {/* Brand Header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-zinc-200/80 shrink-0">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-zinc-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 rounded-lg"
        >
          <AlignLogoMark className="h-7 w-7" />
          <div className="leading-none">
            <span className="text-[15px] font-semibold tracking-tight text-zinc-950 block">
              AlignAI
            </span>
            <span className="text-[11px] text-zinc-500 mt-0.5 block">
              Study Planner
            </span>
          </div>
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Primary Navigation */}
      <nav
        aria-label="Workspace navigation"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-1"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={isMobile ? () => setMobileOpen(false) : undefined}
              aria-current={active ? "page" : undefined}
              className={`group relative flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 ${
                active
                  ? "bg-zinc-900 text-white"
                  : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-950"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-orange-500"
                />
              )}
              <Icon
                className={`h-[18px] w-[18px] shrink-0 transition-colors ${
                  active
                    ? "text-orange-400"
                    : "text-zinc-400 group-hover:text-zinc-700"
                }`}
              />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* Compact System Status & User Footer */}
      <div className="p-3.5 border-t border-zinc-200/80 space-y-3 shrink-0 bg-zinc-50/70">
        <div className="rounded-lg border border-zinc-200/80 bg-white px-3 py-2.5 space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-zinc-500">
              <Database className="h-3.5 w-3.5 text-zinc-400" />
              Storage
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-800">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  status?.storageMode === "neon"
                    ? "bg-emerald-500"
                    : "bg-zinc-400"
                }`}
              />
              {status?.storageMode === "neon" ? "NeonDB" : "Local"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-zinc-500">
              <Cpu className="h-3.5 w-3.5 text-zinc-400" />
              Engine
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium text-zinc-800">
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  status?.aiMode === "bedrock"
                    ? "bg-orange-500"
                    : "bg-teal-500"
                }`}
              />
              {status?.aiMode === "bedrock" ? "Bedrock" : "Local AI"}
            </span>
          </div>
        </div>

        {status?.user && (
          <div className="flex items-center justify-between gap-2 px-0.5">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                aria-hidden="true"
                className="h-8 w-8 rounded-full bg-zinc-900 text-white text-xs font-semibold flex items-center justify-center shrink-0"
              >
                {getInitials(status.user.name)}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-zinc-900 truncate">
                  {status.user.name}
                </p>
                <p className="text-[11px] text-zinc-500 truncate">
                  {status.user.regNo
                    ? `Reg: ${status.user.regNo}`
                    : status.user.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-200/70 hover:text-zinc-900 transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
              aria-label="Sign out"
              title="Sign out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </>
  );

  return (
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex bg-[#f7f7f5] text-zinc-900">
      {/* Desktop Fixed-Height Sidebar (never scrolls with main content) */}
      <aside className="hidden lg:flex lg:w-64 lg:h-dvh lg:flex-col bg-white border-r border-zinc-200/90 shrink-0">
        {sidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-zinc-950/40 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] h-dvh bg-white border-r border-zinc-200 flex flex-col z-10 shadow-xl">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area (independent scroll container on desktop) */}
      <div className="flex-1 flex flex-col min-w-0 lg:h-dvh lg:overflow-hidden">
        <header className="h-16 bg-white/95 backdrop-blur-md border-b border-zinc-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 lg:static z-30 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center rounded-lg border border-zinc-200 text-zinc-700 hover:bg-zinc-50 transition-colors cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-[17px] font-semibold tracking-tight text-zinc-950 truncate">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs text-zinc-500 truncate hidden sm:block mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {headerActions}
            <ReminderBell />
          </div>
        </header>

        <main className="flex-1 lg:overflow-y-auto">
          <div className="p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
