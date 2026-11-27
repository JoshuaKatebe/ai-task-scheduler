"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Cpu, Database, LogOut, Menu, X } from "lucide-react";
import { toast } from "sonner";
import { AlignLogoMark } from "@/components/home/svg-marks";
import {
  BinderCalendarIcon,
  ChecklistCardIcon,
  LedgerChartIcon,
  PaperSvgDefs,
  RoutineClockIcon,
} from "@/components/paper/paper-icons";
import { ReminderBell } from "@/components/reminder-bell";
import { signOutActiveUser } from "@/lib/auth-client";
import type { SystemStatus } from "@/lib/types";

const NAV_ITEMS = [
  {
    href: "/dashboard",
    label: "Today's Schedule",
    description: "Timeline & realignment",
    icon: BinderCalendarIcon,
    accent: "#FFE680",
  },
  {
    href: "/tasks",
    label: "Tasks",
    description: "Priority queue",
    icon: ChecklistCardIcon,
    accent: "#BDEBCB",
  },
  {
    href: "/availability",
    label: "Availability",
    description: "Hours & fixed routine",
    icon: RoutineClockIcon,
    accent: "#BFE0FA",
  },
  {
    href: "/analytics",
    label: "Analytics",
    description: "Adherence & evaluation",
    icon: LedgerChartIcon,
    accent: "#FFC2CF",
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
      {/* Brand Header — Clothbound Study Binder Spine */}
      <div className="h-[68px] px-5 flex items-center justify-between border-b border-ink/15 shrink-0 bg-paper-deep/90">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen rounded"
        >
          <AlignLogoMark className="h-7 w-7 text-ink" />
          <div className="leading-none">
            <span className="font-display text-[17px] tracking-tight text-ink block">
              AlignAI
            </span>
            <span className="font-hand text-sm text-ink-soft -mt-0.5 block">
              Study Desk &amp; Binder
            </span>
          </div>
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-9 w-9 items-center justify-center border border-ink/20 bg-paper text-ink-soft hover:bg-paper-deep hover:text-ink transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      {/* Primary Navigation — Index Binder Tabs */}
      <nav
        aria-label="Workspace navigation"
        className="flex-1 overflow-y-auto px-3.5 py-5 space-y-2"
      >
        <p className="px-2.5 pb-1 font-hand text-base text-ink-soft">
          Notebook sections
        </p>
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={isMobile ? () => setMobileOpen(false) : undefined}
              aria-current={active ? "page" : undefined}
              className={`group relative flex items-center gap-3 px-3.5 py-2.5 text-sm transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen ${
                active
                  ? "bg-paper text-ink border border-ink/25 shadow-sheet -rotate-[0.4deg]"
                  : "text-ink-soft border border-transparent hover:bg-paper/65 hover:text-ink hover:border-ink/15"
              }`}
            >
              {active && (
                <span
                  aria-hidden="true"
                  className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-pen"
                />
              )}
              <Icon
                accent={item.accent}
                className={`h-5 w-5 shrink-0 ${
                  active ? "text-ink" : "text-ink-soft group-hover:text-ink"
                }`}
              />
              <div className="min-w-0 leading-tight">
                <span
                  className={`block truncate ${
                    active ? "font-display text-[14px] text-ink" : "font-body font-medium text-[15px]"
                  }`}
                >
                  {item.label}
                </span>
                <span className="block truncate text-[11px] text-ink-soft/80">
                  {item.description}
                </span>
              </div>
            </Link>
          );
        })}
      </nav>

      {/* Compact System Status Slip & Student Library Card Footer */}
      <div className="p-3.5 border-t border-ink/15 space-y-3 shrink-0 bg-paper-deep/95">
        <div className="border border-dashed border-ink/30 bg-paper px-3 py-2.5 space-y-1.5 text-xs shadow-[0_1px_0_#E6DCC0]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-ink-soft font-body">
              <Database className="h-3.5 w-3.5 text-ink-soft/75" />
              Ledger
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-ink">
              <span
                className={`h-2 w-2 rounded-full ${
                  status?.storageMode === "neon"
                    ? "bg-ledger-green"
                    : "bg-kraft"
                }`}
              />
              {status?.storageMode === "neon" ? "NeonDB" : "Local"}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-ink-soft font-body">
              <Cpu className="h-3.5 w-3.5 text-ink-soft/75" />
              Engine
            </span>
            <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-ink">
              <span
                className={`h-2 w-2 rounded-full ${
                  status?.aiMode === "bedrock" ? "bg-pen" : "bg-ledger-green"
                }`}
              />
              {status?.aiMode === "bedrock" ? "Bedrock" : "Local AI"}
            </span>
          </div>
        </div>

        {status?.user && (
          <div className="flex items-center justify-between gap-2 px-1">
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                aria-hidden="true"
                className="h-8 w-8 bg-ink text-paper font-display text-xs flex items-center justify-center shrink-0 shadow-[2px_2px_0_#C8A87C]"
              >
                {getInitials(status.user.name)}
              </div>
              <div className="min-w-0">
                <p className="font-display text-xs text-ink truncate">
                  {status.user.name}
                </p>
                <p className="font-mono text-[10px] text-ink-soft truncate">
                  {status.user.regNo
                    ? `Reg: ${status.user.regNo}`
                    : status.user.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleSignOut}
              className="inline-flex h-9 w-9 items-center justify-center border border-ink/20 bg-paper text-ink-soft hover:bg-pen hover:text-paper hover:border-pen transition-colors shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-pen"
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
    <div className="min-h-dvh lg:h-dvh lg:overflow-hidden flex store-bg text-ink overflow-x-clip">
      <PaperSvgDefs />

      {/* Desktop Fixed-Height Binder Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:h-dvh lg:flex-col bg-paper-deep border-r border-ink/20 shadow-[2px_0_12px_-6px_rgba(60,45,20,0.28)] grain shrink-0 z-20">
        {sidebarContent(false)}
      </aside>

      {/* Mobile Slide-Over Binder Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex"
          role="dialog"
          aria-modal="true"
          aria-label="Navigation menu"
        >
          <div
            className="fixed inset-0 bg-ink/45 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-72 max-w-[84vw] h-dvh bg-paper-deep border-r border-ink/25 flex flex-col z-10 shadow-sticky grain">
            {sidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Study Desk Area */}
      <div className="flex-1 flex flex-col min-w-0 lg:h-dvh lg:overflow-hidden">
        <header className="h-[68px] bg-paper/95 backdrop-blur-sm border-b border-ink/15 shadow-[0_1px_0_#E6DCC0] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 sticky top-0 lg:static z-30 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden inline-flex h-10 w-10 items-center justify-center border border-ink/25 bg-paper text-ink hover:bg-paper-deep transition-colors cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl tracking-tight text-ink truncate leading-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="font-body text-xs sm:text-[13px] text-ink-soft truncate hidden sm:block mt-0.5">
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

        <main className="flex-1 lg:overflow-y-auto overflow-x-clip">
          <div className="p-4 sm:p-6 lg:p-8 max-w-[1320px] w-full mx-auto">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
