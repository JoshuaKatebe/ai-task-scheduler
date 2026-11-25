import Link from "next/link";
import {
  ArrowRight,
  BrainCircuit,
  CalendarClock,
  CheckCircle2,
  Database,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { isDatabaseConfigured } from "@/db";
import { getCurrentUser } from "@/lib/auth-session";

export default async function LandingPage() {
  const user = await getCurrentUser();
  const dbActive = isDatabaseConfigured();

  return (
    <div className="min-h-screen bg-[#0d1120] text-slate-100 flex flex-col">
      <header className="border-b border-white/10 bg-[#131729]/80 backdrop-blur-md">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-[#ef4444]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#f59e0b]" />
              <span className="h-2.5 w-2.5 rounded-full bg-[#10b981]" />
            </div>
            <span className="font-semibold tracking-tight text-white">
              AlignAI
            </span>
            <span className="hidden sm:inline-block text-xs text-slate-400 border-l border-white/15 pl-3">
              Student Task Alignment & Scheduling System
            </span>
          </div>

          <div className="flex items-center gap-3">
            {user ? (
              <Link
                href="/dashboard"
                className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400 transition-colors"
              >
                Open Dashboard
                <ArrowRight className="h-4 w-4" />
              </Link>
            ) : (
              <>
                <Link
                  href="/sign-in"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-300 hover:text-white transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/sign-up"
                  className="inline-flex items-center gap-2 rounded-lg bg-indigo-500 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-400 transition-colors"
                >
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-6xl px-6 py-16 lg:py-24">
        <div className="max-w-3xl space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3.5 py-1 text-xs font-medium text-emerald-300">
            <Sparkles className="h-3.5 w-3.5" />
            BE VIII Final Project — Adaptive Student Routine Engine
          </div>

          <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight text-white leading-[1.12]">
            Decide what matters first, fit it into your real day, and adapt
            when plans change.
          </h1>

          <p className="text-lg text-slate-300 leading-relaxed max-w-2xl">
            Conventional task apps only store reminders. AlignAI scores your
            assignments, exams, and personal commitments, builds an
            overlap-free timetable around lectures and routines, and
            automatically realigns the rest of your day when tasks slip or
            finish early.
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-2">
            <Link
              href={user ? "/dashboard" : "/sign-in"}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-500 px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:bg-indigo-400 transition-colors"
            >
              {user ? "Go to Today's Schedule" : "Launch Planner Workspace"}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/sign-in"
              className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-5 py-3 text-sm font-medium text-slate-200 hover:bg-white/10 transition-colors"
            >
              {dbActive
                ? "Sign In with NeonDB Account"
                : "Try Demo Student Mode"}
            </Link>
          </div>
        </div>

        {/* Core 3 Pillars from 0th Review: Decide, Fit, Adapt */}
        <section className="mt-16 grid gap-6 md:grid-cols-3">
          <div className="rounded-2xl border border-white/10 bg-[#131729] p-6 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-amber-500/15 text-amber-400 flex items-center justify-center">
              <BrainCircuit className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-white">1. Decide</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Amazon Bedrock scores every pending task on deadline urgency,
              academic importance, duration, and cognitive load with clear
              explanations.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#131729] p-6 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-emerald-500/15 text-emerald-400 flex items-center justify-center">
              <CalendarClock className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-white">2. Fit</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              A deterministic constraint solver packs prioritized tasks into
              available time windows around lectures, labs, church, and breaks
              without overlaps.
            </p>
          </div>

          <div className="rounded-2xl border border-white/10 bg-[#131729] p-6 space-y-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-500/15 text-indigo-400 flex items-center justify-center">
              <RefreshCw className="h-5 w-5" />
            </div>
            <h2 className="text-lg font-semibold text-white">3. Adapt</h2>
            <p className="text-sm text-slate-400 leading-relaxed">
              Delayed on a lab, finished early, or hit with an urgent
              assignment? Realign the remaining schedule in one click with a
              full change diff.
            </p>
          </div>
        </section>

        {/* Architecture Footer Strip */}
        <section className="mt-12 rounded-2xl border border-white/10 bg-[#131729]/70 p-6 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6 text-xs text-slate-300">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-400" />
              Next.js 16 App Router
            </span>
            <span className="inline-flex items-center gap-2">
              <Database className="h-4 w-4 text-indigo-400" />
              NeonDB Postgres + Drizzle ORM (Local Fallback Ready)
            </span>
            <span className="inline-flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-amber-400" />
              Amazon Bedrock AI + Constraint Solver
            </span>
          </div>
          <span className="text-xs text-slate-400">
            Student: Gift Nachela · Reg. No: 23211055033
          </span>
        </section>
      </main>
    </div>
  );
}
