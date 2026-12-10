"use client"

import {
  CalendarClock,
  CheckSquare,
  Droplet,
  Dumbbell,
  type LucideIcon,
} from "lucide-react"
import { MotionConfig, motion } from "motion/react"
import { useState, useSyncExternalStore } from "react"

import { CyclePanel } from "@/components/dashboard/cycle-panel"
import {
  DeadlinesPanel,
  urgencyColor,
} from "@/components/dashboard/deadlines-panel"
import { RollingText, fadeUp, stagger } from "@/components/dashboard/motion"
import { GymPanel } from "@/components/dashboard/gym-panel"
import { TasksPanel } from "@/components/dashboard/tasks-panel"
import { Card } from "@/components/dashboard/ui"
import AppleActivityCard from "@/components/kokonutui/apple-activity-card"
import SmoothTab from "@/components/kokonutui/smooth-tab"
import { PHASE_INFO, cycleStatus } from "@/lib/cycle"
import {
  diffDays,
  formatLong,
  relativeDays,
  todayISO,
  weekdayIndex,
} from "@/lib/dates"
import { isTaskDone, useAppData } from "@/lib/use-app-data"
import { cn } from "@/lib/utils"

const noop = () => () => {}

/** The dashboard depends on the device's date and storage: render it on the client. */
export function Dashboard() {
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false
  )
  if (!mounted) return <div className="min-h-svh bg-zinc-950" />
  return (
    <MotionConfig reducedMotion="user">
      <DashboardInner />
    </MotionConfig>
  )
}

function greeting() {
  const h = new Date().getHours()
  if (h < 12) return "Good morning"
  if (h < 18) return "Good afternoon"
  return "Good evening"
}

function DashboardInner() {
  const [today] = useState(todayISO)
  const actions = useAppData(today)
  const { data } = actions
  const [tab, setTab] = useState("tasks")

  const cycle = cycleStatus(data.cycle, today)
  const gymToday = data.gym[weekdayIndex(today)]
  const work = data.tasks.filter((t) => t.kind === "work")
  const chores = data.tasks.filter((t) => t.kind === "chore")
  const doneCount = (list: typeof work) =>
    list.filter((t) => isTaskDone(t, today)).length
  const nextDeadline = data.deadlines
    .filter((d) => !d.done)
    .sort((a, b) => a.due.localeCompare(b.due))[0]
  const tasksLeft =
    work.length + chores.length - doneCount(work) - doneCount(chores)

  const tiles: {
    id: string
    icon: LucideIcon
    label: string
    value: string
    sub: string
    accent: string
    valueClass?: string
  }[] = [
    {
      id: "gym",
      icon: Dumbbell,
      label: "Gym today",
      value: gymToday.focus,
      sub: gymToday.rest ? "Recover well" : "Let's go 💪",
      accent: "text-lime-300",
    },
    {
      id: "cycle",
      icon: Droplet,
      label: "Cycle",
      value: cycle ? `Day ${cycle.day}` : "Not set",
      sub: cycle
        ? `${PHASE_INFO[cycle.phase].label} · period ${relativeDays(cycle.daysUntilNext).toLowerCase()}`
        : "Log your period",
      accent: "text-rose-300",
    },
    {
      id: "deadlines",
      icon: CalendarClock,
      label: "Next deadline",
      value: nextDeadline ? nextDeadline.title : "All clear",
      sub: nextDeadline
        ? relativeDays(diffDays(today, nextDeadline.due))
        : "Nothing due",
      accent: "text-amber-300",
      valueClass: nextDeadline
        ? urgencyColor(diffDays(today, nextDeadline.due))
        : undefined,
    },
    {
      id: "tasks",
      icon: CheckSquare,
      label: "Tasks left",
      value: String(tasksLeft),
      sub: `${doneCount(work) + doneCount(chores)} done today`,
      accent: "text-sky-300",
    },
  ]

  const tabs = [
    {
      id: "tasks",
      title: "Tasks",
      icon: CheckSquare,
      content: (
        <TasksPanel tasks={data.tasks} today={today} actions={actions} />
      ),
    },
    {
      id: "deadlines",
      title: "Due",
      icon: CalendarClock,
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
      icon: Droplet,
      content: (
        <CyclePanel cycle={data.cycle} today={today} actions={actions} />
      ),
    },
    {
      id: "gym",
      title: "Gym",
      icon: Dumbbell,
      content: (
        <GymPanel gym={data.gym} today={today} phase={cycle?.phase ?? null} />
      ),
    },
  ]

  return (
    <main className="min-h-svh bg-zinc-950 text-zinc-100">
      <div className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-[radial-gradient(ellipse_at_top,rgba(163,230,53,0.08),transparent_60%)]" />
      <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:py-10">
        <motion.div
          className="flex flex-col gap-4"
          variants={stagger}
          initial="hidden"
          animate="show"
        >
          <motion.header variants={fadeUp}>
            <p className="text-sm text-zinc-500">{formatLong(today)}</p>
            <h1 className="text-2xl font-semibold tracking-tight">
              {greeting()} ✨
            </h1>
          </motion.header>

          <div className="grid grid-cols-2 gap-3">
            {tiles.map((t) => (
              <motion.button
                key={t.id}
                type="button"
                variants={fadeUp}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.97 }}
                onClick={() => setTab(t.id)}
                aria-label={`${t.label}: ${t.value}. Open ${t.id} tab`}
                className="rounded-2xl text-left outline-none focus-visible:ring-2 focus-visible:ring-zinc-400"
              >
                <Card className="h-full transition-colors hover:border-white/[0.12] hover:bg-zinc-900">
                  <div className="flex items-center gap-1.5 text-xs text-zinc-500">
                    <t.icon className={cn("size-3.5", t.accent)} />
                    {t.label}
                  </div>
                  <p
                    className={cn(
                      "mt-2 line-clamp-2 text-base leading-snug font-semibold",
                      t.valueClass ?? "text-zinc-50"
                    )}
                  >
                    <RollingText value={t.value} />
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500">{t.sub}</p>
                </Card>
              </motion.button>
            ))}
          </div>

          <motion.div variants={fadeUp}>
            <Card className="p-0">
              <AppleActivityCard
                title="Today's progress"
                titleAs="h2"
                activities={[
                  {
                    label: "WORK",
                    color: "#38BDF8",
                    colorEnd: "#7DD3FC",
                    size: 150,
                    current: doneCount(work),
                    target: Math.max(work.length, 1),
                    unit: "TASKS",
                  },
                  {
                    label: "CHORES",
                    color: "#A78BFA",
                    colorEnd: "#C4B5FD",
                    size: 116,
                    current: doneCount(chores),
                    target: Math.max(chores.length, 1),
                    unit: "DONE",
                  },
                  {
                    label: "CYCLE",
                    color: "#FB7185",
                    colorEnd: "#FDA4AF",
                    size: 82,
                    current: cycle ? Math.min(cycle.day, cycle.cycleLength) : 0,
                    target: cycle?.cycleLength ?? 28,
                    unit: "DAYS",
                  },
                ]}
              />
            </Card>
          </motion.div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.2, ease: [0.23, 1, 0.32, 1] }}
        >
          <SmoothTab
            items={tabs}
            value={tab}
            onChange={setTab}
            label="Sections"
            className="max-w-none [&>div:last-child]:border-white/[0.06] [&>div:last-child]:bg-zinc-900/60"
          />
        </motion.div>
      </div>
    </main>
  )
}
