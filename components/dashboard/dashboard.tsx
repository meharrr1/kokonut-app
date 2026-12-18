"use client"

import { Dumbbell, Hourglass, ListTodo, Moon } from "lucide-react"
import { MotionConfig, motion } from "motion/react"
import { useEffect, useState, useSyncExternalStore } from "react"

import { CyclePanel } from "@/components/dashboard/cycle-panel"
import { DeadlinesPanel } from "@/components/dashboard/deadlines-panel"
import { GymPanel } from "@/components/dashboard/gym-panel"
import { TasksPanel } from "@/components/dashboard/tasks-panel"
import SmoothTab from "@/components/kokonutui/smooth-tab"
import { PHASE_INFO, cycleStatus } from "@/lib/cycle"
import {
  diffDays,
  formatLong,
  relativeDays,
  todayISO,
  weekdayIndex,
} from "@/lib/dates"
import { weekPlan } from "@/lib/gym"
import { PALETTES, PaletteContext, type PaletteId } from "@/lib/palette"
import { isTaskDone, useAppData } from "@/lib/use-app-data"

const noop = () => () => {}

/** Depends on the device's date and storage, so it renders on the client only. */
export function Dashboard() {
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false
  )
  if (!mounted) return <div className="min-h-svh bg-ink" />
  return (
    <MotionConfig reducedMotion="user">
      <DashboardInner />
    </MotionConfig>
  )
}

function greeting() {
  const h = new Date().getHours()
  if (h < 5) return "Up late?"
  if (h < 12) return "Good morning"
  if (h < 18) return "Good afternoon"
  return "Good evening"
}

function DashboardInner() {
  const [today] = useState(todayISO)
  const actions = useAppData(today)
  const { data } = actions
  const [tab, setTab] = useState("tasks")
  const [paletteId] = useState<PaletteId>(() => {
    const saved = localStorage.getItem("daily-palette")
    return saved && saved in PALETTES ? (saved as PaletteId) : "midnight"
  })
  const palette = PALETTES[paletteId]
  useEffect(() => {
    document.documentElement.dataset.palette = paletteId
  }, [paletteId])

  const cycle = cycleStatus(data.cycle, today)
  const gymToday = data.gym[weekPlan(data.gymLog, today)[weekdayIndex(today)]]
  const left = data.tasks.filter((t) => !isTaskDone(t, today)).length
  const next = data.deadlines
    .filter((d) => !d.done)
    .sort((a, b) => a.due.localeCompare(b.due))[0]

  const tabs = [
    {
      id: "tasks",
      title: "Today",
      icon: ListTodo,
      content: (
        <TasksPanel tasks={data.tasks} today={today} actions={actions} />
      ),
    },
    {
      id: "deadlines",
      title: "Due",
      icon: Hourglass,
      content: (
        <DeadlinesPanel
          deadlines={data.deadlines}
          today={today}
          actions={actions}
        />
      ),
    },
    {
      id: "cycle",
      title: "Cycle",
      icon: Moon,
      content: (
        <CyclePanel cycle={data.cycle} today={today} actions={actions} />
      ),
    },
    {
      id: "gym",
      title: "Gym",
      icon: Dumbbell,
      content: (
        <GymPanel
          gym={data.gym}
          gymLog={data.gymLog}
          today={today}
          phase={cycle?.phase ?? null}
          actions={actions}
        />
      ),
    },
  ]

  return (
    <PaletteContext value={palette}>
      <main className="relative min-h-svh overflow-hidden bg-ink text-cream transition-colors duration-700">
        <Backdrop />
        <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:py-14">
          <header className="lg:sticky lg:top-14">
            <motion.p
              className="font-label text-[11px] font-bold tracking-[0.28em] text-cream/55 uppercase"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              {formatLong(today)}
            </motion.p>
            <h1
              className="mt-3 font-display text-6xl leading-[0.95] font-medium tracking-tight sm:text-7xl"
              aria-label={greeting()}
            >
              {greeting()
                .split(" ")
                .map((word, w, words) => (
                  <span key={w} className="inline-block whitespace-nowrap">
                    {word.split("").map((c, i) => (
                      <motion.span
                        key={i}
                        aria-hidden="true"
                        className="inline-block"
                        initial={{ opacity: 0, y: 40, rotate: 12 }}
                        animate={{ opacity: 1, y: 0, rotate: 0 }}
                        whileHover={{ y: -8, color: "var(--k-accent)" }}
                        transition={{
                          type: "spring",
                          stiffness: 300,
                          damping: 18,
                          delay: (w * 6 + i) * 0.035,
                        }}
                      >
                        {c}
                      </motion.span>
                    ))}
                    {w < words.length - 1 && "\u00a0"}
                  </span>
                ))}
            </h1>
            <motion.p
              className="mt-6 max-w-md text-lg leading-relaxed text-cream/60"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.5, duration: 0.5 }}
            >
              It&apos;s{" "}
              <Hl onGo={setTab} to="gym" color={palette.phase.ovulatory[0]}>
                {gymToday.rest ? "a rest day" : `${gymToday.focus} day`}
              </Hl>
              {cycle && (
                <>
                  , you&apos;re on{" "}
                  <Hl
                    onGo={setTab}
                    to="cycle"
                    color={palette.phase.menstrual[1]}
                  >
                    cycle day {cycle.day}
                  </Hl>{" "}
                  ({PHASE_INFO[cycle.phase].label.toLowerCase()})
                </>
              )}
              , with{" "}
              <Hl onGo={setTab} to="tasks" color="var(--k-accent)">
                {left === 0
                  ? "nothing"
                  : `${left} ${left === 1 ? "thing" : "things"}`}
              </Hl>{" "}
              left to do
              {next ? (
                <>
                  {" "}
                  and{" "}
                  <Hl
                    onGo={setTab}
                    to="deadlines"
                    color={palette.phase.follicular[0]}
                  >
                    {next.title}
                  </Hl>{" "}
                  {diffDays(today, next.due) < 0
                    ? "is overdue"
                    : `is due ${relativeDays(diffDays(today, next.due)).toLowerCase()}`}
                </>
              ) : null}
              .
            </motion.p>
          </header>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3, ease: [0.23, 1, 0.32, 1] }}
          >
            <SmoothTab
              items={tabs}
              value={tab}
              onChange={setTab}
              label="Sections"
              activeColor="bg-cream"
              activeTextColor="text-night"
              className="max-w-none [&>div:first-child>div]:bg-cream/[0.07] [&>div:last-child]:border-transparent [&>div:last-child]:bg-transparent"
            />
          </motion.div>
        </div>
        {/* Film grain over everything, for a velvety, printed feel. */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-50 mix-blend-overlay"
          style={{
            opacity: "var(--k-grain)",
            backgroundImage:
              "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E\")",
          }}
        />
      </main>
    </PaletteContext>
  )
}

/** A highlighted word in the summary sentence that jumps to its tab. */
function Hl({
  to,
  color,
  onGo,
  children,
}: {
  to: string
  color: string
  onGo: (tab: string) => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      onClick={() => onGo(to)}
      className="font-medium transition-[text-shadow] hover:[text-shadow:0_0_16px_currentColor]"
      style={{ color }}
    >
      {children}
    </button>
  )
}

/** Black sky with a faint aurora low on the page, as in a night-sky photo. */
function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0">
      <div className="absolute inset-x-0 bottom-0 h-[55vh] bg-[radial-gradient(60%_80%_at_20%_100%,var(--k-aurora-1),transparent_70%),radial-gradient(50%_70%_at_80%_100%,var(--k-aurora-2),transparent_70%),radial-gradient(40%_60%_at_55%_100%,var(--k-aurora-3),transparent_70%)]" />
      <div className="absolute inset-0 bg-[radial-gradient(1px_1px_at_12%_18%,rgba(255,255,255,0.7),transparent),radial-gradient(1px_1px_at_72%_12%,rgba(255,255,255,0.5),transparent),radial-gradient(1px_1px_at_38%_42%,rgba(255,122,162,0.6),transparent),radial-gradient(1px_1px_at_88%_58%,rgba(185,166,255,0.6),transparent),radial-gradient(1px_1px_at_22%_76%,rgba(255,255,255,0.5),transparent),radial-gradient(1px_1px_at_60%_88%,rgba(255,255,255,0.4),transparent),radial-gradient(1px_1px_at_50%_8%,rgba(255,255,255,0.5),transparent),radial-gradient(1px_1px_at_93%_30%,rgba(255,255,255,0.4),transparent)]" />
    </div>
  )
}
