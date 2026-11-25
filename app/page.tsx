import Image from "next/image";
import Link from "next/link";
import {
  ArrowUpRight,
  Brain,
  CalendarCheck,
  ClockClockwise,
  SlidersHorizontal,
} from "@phosphor-icons/react/ssr";
import { RealignmentSandbox } from "@/components/home/realignment-sandbox";
import { RevealBlock } from "@/components/home/scroll-reveal";
import {
  AlignLogoMark,
  BentoHatchPattern,
  BentoRuledTimePattern,
  DeadlineCurveGraphic,
  InkUnderline,
  RotatingStampSeal,
  SteppedSectionEdge,
  TechStackLogos,
} from "@/components/home/svg-marks";
import { getCurrentUser } from "@/lib/auth-session";

export default async function HomePage() {
  const user = await getCurrentUser();
  const plannerHref = user ? "/dashboard" : "/sign-in";

  return (
    <div className="min-h-[100dvh] bg-zinc-50 text-zinc-900 dark:bg-zinc-950 dark:text-zinc-100 selection:bg-orange-600 selection:text-white">
      {/* Subtle fixed SVG paper-fibre grain (zero scroll repaint cost) */}
      <div className="ats-paper-grain" aria-hidden="true" />

      {/* Top Navigation (64px height, single line on desktop) */}
      <header className="sticky top-0 z-30 h-16 border-b border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-50/85 dark:bg-zinc-950/85 backdrop-blur-md">
        <div className="mx-auto max-w-7xl h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-zinc-900 dark:text-zinc-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600 rounded-lg"
          >
            <AlignLogoMark className="h-7 w-7" />
            <span className="text-base font-semibold tracking-tight">
              AlignAI
            </span>
          </Link>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-zinc-600 dark:text-zinc-400"
          >
            <a
              href="#live-demo"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              Live Demo
            </a>
            <a
              href="#how-it-works"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              Capabilities
            </a>
            <a
              href="#architecture"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              Architecture
            </a>
          </nav>

          <div className="flex items-center gap-3">
            {!user && (
              <Link
                href="/sign-in"
                className="hidden sm:inline-flex min-h-[40px] items-center px-3 text-sm font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-zinc-100 transition-colors"
              >
                Sign in
              </Link>
            )}
            <Link
              href={plannerHref}
              className="min-h-[44px] whitespace-nowrap inline-flex items-center gap-1.5 rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-zinc-50 hover:bg-zinc-800 active:scale-[0.98] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
            >
              Open Planner
              <ArrowUpRight size={16} weight="bold" />
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Section 1: Asymmetric Split Hero (fits initial viewport, max 4 text elements) */}
        <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-10 pb-16 lg:pt-16 lg:pb-20 min-h-[calc(100dvh-4rem)] flex items-center">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center w-full">
            <div className="lg:col-span-7 space-y-6">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-orange-600 dark:text-orange-500 font-medium">
                Student Routine Engine
              </p>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-semibold tracking-tighter text-zinc-900 dark:text-zinc-50 leading-[1.08]">
                Plan your study day, then{" "}
                <span className="relative inline-block italic leading-[1.12] pb-1 pr-1">
                  adapt
                  <InkUnderline />
                </span>{" "}
                in seconds.
              </h1>

              <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-[54ch]">
                AlignAI ranks coursework by deadline urgency, packs focus blocks
                around fixed lectures, and replans automatically when tasks
                slip.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <Link
                  href={plannerHref}
                  className="min-h-[48px] whitespace-nowrap inline-flex items-center gap-2 rounded-full bg-zinc-900 px-6 py-3 text-sm font-medium text-zinc-50 hover:bg-zinc-800 active:scale-[0.98] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
                >
                  Open Planner
                  <ArrowUpRight size={17} weight="bold" />
                </Link>

                <a
                  href="#live-demo"
                  className="min-h-[48px] whitespace-nowrap inline-flex items-center gap-2 rounded-full border border-zinc-300 bg-white px-6 py-3 text-sm font-medium text-zinc-900 hover:bg-zinc-100 active:scale-[0.98] dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
                >
                  Try Live Demo
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 relative">
              <div className="relative mx-auto max-w-md lg:max-w-none aspect-[3/4] rounded-2xl overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-[0_24px_60px_rgba(24,24,27,0.10)] dark:shadow-none">
                <Image
                  src="/images/hero-desk.jpg"
                  alt="University student desk with an open dot-grid time-block notebook, burnt-orange highlight stroke, laptop, and morning window light"
                  fill
                  priority
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  className="object-cover"
                />
              </div>

              <RotatingStampSeal className="hidden sm:block absolute -bottom-6 -left-6 z-10" />
            </div>
          </div>
        </section>

        {/* Section 2: Infrastructure Logo Bar (under hero, SVG marks only) */}
        <section
          aria-label="Core technology stack"
          className="border-y border-zinc-200/80 dark:border-zinc-800/80 bg-zinc-100/60 dark:bg-zinc-900/40 py-8"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <TechStackLogos />
          </div>
        </section>

        {/* Section 3: Interactive Adaptive Realignment Sandbox */}
        <section
          id="live-demo"
          className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-20 lg:py-28"
        >
          <RevealBlock className="space-y-3 mb-10 max-w-2xl">
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
              When your Tuesday slips, your timetable recalculates.
            </h2>
            <p className="text-base text-zinc-600 dark:text-zinc-400 leading-relaxed max-w-[60ch]">
              Trigger a real disruption below to see how the solver locks
              lectures and repacks every remaining focus block.
            </p>
          </RevealBlock>

          <RevealBlock delay={0.08}>
            <RealignmentSandbox />
          </RevealBlock>
        </section>

        {/* Architectural Stepped SVG Section Divider */}
        <SteppedSectionEdge fillClassName="fill-zinc-100/80 dark:fill-zinc-900/50" />

        {/* Section 4: Asymmetric 4-Cell Bento Grid (4 items = 4 diverse cells) */}
        <section
          id="how-it-works"
          className="bg-zinc-100/80 dark:bg-zinc-900/50 py-20 lg:py-28"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <RevealBlock className="space-y-3 mb-12 max-w-2xl">
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-orange-600 dark:text-orange-500 font-medium">
                System Capabilities
              </p>
              <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50 leading-tight">
                Built for how university days actually unfold.
              </h2>
            </RevealBlock>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
              {/* Cell 1 (7 cols): Hatching Pattern + Bedrock Scoring */}
              <RevealBlock className="md:col-span-7 relative overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-7 sm:p-8 flex flex-col justify-between gap-8">
                <BentoHatchPattern id="bento-hatch-1" />
                <div className="relative z-10 space-y-3 max-w-lg">
                  <div className="h-10 w-10 rounded-xl bg-orange-600/10 text-orange-600 dark:text-orange-500 flex items-center justify-center">
                    <Brain size={22} weight="duotone" />
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                    Multi-factor urgency scoring
                  </h3>
                  <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Amazon Bedrock evaluates submission cutoffs, task category,
                    estimated effort, and cognitive load to rank what deserves
                    your sharpest hours.
                  </p>
                </div>

                <div className="relative z-10 grid sm:grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/95 dark:bg-zinc-950/90 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        Exam Revision
                      </span>
                      <span className="font-mono text-xs font-semibold text-orange-600 dark:text-orange-500">
                        Score 95
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                      Gradient Boosting Proofs
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      Deep load, morning window preferred
                    </p>
                  </div>

                  <div className="rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-zinc-50/95 dark:bg-zinc-950/90 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                        Personal Errand
                      </span>
                      <span className="font-mono text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                        Score 42
                      </span>
                    </div>
                    <p className="text-sm font-semibold text-zinc-900 dark:text-zinc-100 mt-1">
                      Weekly Groceries & Prep
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                      Light load, placed after 17:00
                    </p>
                  </div>
                </div>
              </RevealBlock>

              {/* Cell 2 (5 cols): Real Campus Atrium Photograph + Hard Routine Anchors */}
              <RevealBlock
                delay={0.06}
                className="md:col-span-5 relative min-h-[340px] overflow-hidden rounded-2xl border border-zinc-200 dark:border-zinc-800 flex flex-col justify-end p-7 sm:p-8"
              >
                <Image
                  src="/images/campus-atrium.jpg"
                  alt="Sunlit university study atrium with timber desks and concrete pillars"
                  fill
                  sizes="(max-width: 768px) 100vw, 40vw"
                  className="object-cover"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-gradient-to-t from-zinc-950/90 via-zinc-950/45 to-transparent"
                />
                <div className="relative z-10 space-y-2 text-zinc-50">
                  <CalendarCheck
                    size={22}
                    weight="duotone"
                    className="text-orange-400"
                  />
                  <h3 className="text-xl font-semibold tracking-tight">
                    Immovable campus anchors
                  </h3>
                  <p className="text-sm text-zinc-200 leading-relaxed">
                    Lectures, labs, church fellowship, and transit windows lock
                    into the grid first so study blocks never double-book you.
                  </p>
                </div>
              </RevealBlock>

              {/* Cell 3 (5 cols): High-Contrast Charcoal + Ruled Time Grid */}
              <RevealBlock
                delay={0.1}
                className="md:col-span-5 relative overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 text-zinc-100 p-7 sm:p-8 flex flex-col justify-between gap-8"
              >
                <BentoRuledTimePattern id="bento-ruled-3" />
                <div className="relative z-10 space-y-3">
                  <div className="h-10 w-10 rounded-xl bg-orange-500/15 text-orange-400 flex items-center justify-center">
                    <SlidersHorizontal size={22} weight="duotone" />
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight text-white">
                    Focus splitting with recovery buffers
                  </h3>
                  <p className="text-sm text-zinc-300 leading-relaxed">
                    Long 150-minute assignments split cleanly at your personal
                    focus cap with automatic 15-minute rest intervals.
                  </p>
                </div>

                <div className="relative z-10 flex items-center gap-2 font-mono text-xs">
                  <div className="flex-1 rounded-xl bg-zinc-800 border border-zinc-700 px-3 py-2.5">
                    <span className="text-zinc-400 block text-[10px]">
                      Part 1
                    </span>
                    <span className="text-white font-semibold">90 min</span>
                  </div>
                  <div className="rounded-xl bg-orange-500/20 border border-orange-500/40 px-3 py-2.5 text-orange-300">
                    <span className="block text-[10px]">Buffer</span>
                    <span className="font-semibold">15m</span>
                  </div>
                  <div className="flex-1 rounded-xl bg-zinc-800 border border-zinc-700 px-3 py-2.5">
                    <span className="text-zinc-400 block text-[10px]">
                      Part 2
                    </span>
                    <span className="text-white font-semibold">60 min</span>
                  </div>
                </div>
              </RevealBlock>

              {/* Cell 4 (7 cols): Deadline Risk Curve SVG */}
              <RevealBlock
                delay={0.14}
                className="md:col-span-7 rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-zinc-900 p-7 sm:p-8 flex flex-col justify-between gap-6"
              >
                <div className="space-y-3 max-w-lg">
                  <div className="h-10 w-10 rounded-xl bg-orange-600/10 text-orange-600 dark:text-orange-500 flex items-center justify-center">
                    <ClockClockwise size={22} weight="duotone" />
                  </div>
                  <h3 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                    Early overload warnings before nightfall
                  </h3>
                  <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    Instead of alerting you at 20:55 that a paper is due at
                    21:00, the constraint solver flags capacity shortfalls the
                    moment your day gets packed.
                  </p>
                </div>

                <div className="text-zinc-800 dark:text-zinc-200 pt-2">
                  <DeadlineCurveGraphic />
                </div>
              </RevealBlock>
            </div>
          </div>
        </section>

        {/* Section 5: Research Grounding & Engineering Pillars (Hairline top-borders, no card boxes) */}
        <section
          id="architecture"
          className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-20 lg:py-28"
        >
          <RevealBlock className="max-w-3xl space-y-4">
            <blockquote className="text-2xl sm:text-3xl font-medium tracking-tight text-zinc-900 dark:text-zinc-100 leading-snug">
              &ldquo;Conventional task apps remind students what is due, leaving
              the hardest decisions of what to do first and how to recover a
              disrupted day entirely unassisted.&rdquo;
            </blockquote>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Gift Nachela - BE VIII Final Project Research (Reg. No.
              23211055033)
            </p>
          </RevealBlock>

          <div className="mt-14 grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            <RevealBlock
              delay={0.04}
              className="border-t border-zinc-300 dark:border-zinc-800 pt-5 space-y-2"
            >
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Hybrid AI + Interval Solver
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Combines Amazon Bedrock structured schema reasoning with a
                deterministic interval-subtraction engine so schedules stay
                mathematically overlap-free.
              </p>
            </RevealBlock>

            <RevealBlock
              delay={0.1}
              className="border-t border-zinc-300 dark:border-zinc-800 pt-5 space-y-2"
            >
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Dual-Mode Persistence
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Runs on Neon Serverless Postgres and Drizzle ORM in production,
                with an automatic seeded local store so reviewers can test
                offline immediately.
              </p>
            </RevealBlock>

            <RevealBlock
              delay={0.16}
              className="border-t border-zinc-300 dark:border-zinc-800 pt-5 space-y-2"
            >
              <h3 className="text-base font-semibold text-zinc-900 dark:text-zinc-100">
                Built-In Usability Evaluation
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                Tracks block adherence rates, realignment audit logs, and
                exportable tester scores to support empirical evaluation.
              </p>
            </RevealBlock>
          </div>
        </section>

        {/* Section 6: Focused Closing Band */}
        <section className="border-t border-zinc-200 dark:border-zinc-800 bg-zinc-100/70 dark:bg-zinc-900/50 py-20">
          <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center space-y-6">
            <h2 className="text-3xl sm:text-4xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              Ready to align today&apos;s workload?
            </h2>
            <p className="text-base text-zinc-600 dark:text-zinc-400 max-w-xl mx-auto leading-relaxed">
              Launch straight into a pre-seeded student workspace in local mode,
              or sign in to build your own weekly routine.
            </p>
            <div className="pt-1">
              <Link
                href={plannerHref}
                className="min-h-[48px] whitespace-nowrap inline-flex items-center gap-2 rounded-full bg-zinc-900 px-7 py-3 text-sm font-medium text-zinc-50 hover:bg-zinc-800 active:scale-[0.98] dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-200 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-600"
              >
                Open Planner
                <ArrowUpRight size={17} weight="bold" />
              </Link>
            </div>
          </div>
        </section>
      </main>

      {/* Clean Single-Row Footer */}
      <footer className="border-t border-zinc-200 dark:border-zinc-800 py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          <div className="flex items-center gap-2.5">
            <AlignLogoMark className="h-5 w-5 text-zinc-800 dark:text-zinc-200" />
            <span className="font-medium text-zinc-800 dark:text-zinc-200">
              AlignAI
            </span>
            <span>- Personal Task Alignment & Scheduling System</span>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <Link
              href="/dashboard"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              Schedule
            </Link>
            <Link
              href="/tasks"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              Tasks
            </Link>
            <Link
              href="/availability"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              Routine
            </Link>
            <Link
              href="/analytics"
              className="hover:text-zinc-900 dark:hover:text-zinc-100 transition-colors"
            >
              Evaluation
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
