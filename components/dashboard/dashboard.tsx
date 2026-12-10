"use client"

import { Bomb, CircleDot, Dumbbell, Orbit as OrbitIcon } from "lucide-react"
import { MotionConfig, motion } from "motion/react"
import { useState, useSyncExternalStore } from "react"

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
import { isTaskDone, useAppData } from "@/lib/use-app-data"

const noop = () => () => {}

/** Depends on the device's date and storage, so it renders on the client only. */
export function Dashboard() {
  const mounted = useSyncExternalStore(
    noop,
    () => true,
    () => false
  )
  if (!mounted) return <div className="min-h-svh bg-black" />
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

  const cycle = cycleStatus(data.cycle, today)
  const gymToday = data.gym[weekdayIndex(today)]
  const left = data.tasks.filter((t) => !isTaskDone(t, today)).length
  const next = data.deadlines
    .filter((d) => !d.done)
    .sort((a, b) => a.due.localeCompare(b.due))[0]

  const tabs = [
    {
      id: "tasks",
      title: "Pop",
      icon: CircleDot,
      content: (
        <TasksPanel tasks={data.tasks} today={today} actions={actions} />
      ),
    },
    {
      id: "deadlines",
      title: "Fuses",
      icon: Bomb,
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
      icon: OrbitIcon,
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
          workouts={data.workouts}
          today={today}
          phase={cycle?.phase ?? null}
          actions={actions}
        />
      ),
    },
  ]

  return (
    <main className="relative min-h-svh overflow-hidden bg-black text-zinc-100">
      <Aurora />
      <div className="relative mx-auto grid max-w-6xl grid-cols-[minmax(0,1fr)] gap-8 px-4 py-8 sm:px-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:items-start lg:py-14">
        <header className="lg:sticky lg:top-14">
          <motion.p
            className="text-sm text-zinc-500"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
          >
            {formatLong(today)}
          </motion.p>
          <h1
            className="mt-1 text-5xl leading-[0.95] font-semibold tracking-tight sm:text-6xl"
            aria-label={greeting()}
          >
            {greeting()
              .split("")
              .map((c, i) => (
                <motion.span
                  key={i}
                  aria-hidden="true"
                  className="inline-block"
                  initial={{ opacity: 0, y: 40, rotate: 12 }}
                  animate={{ opacity: 1, y: 0, rotate: 0 }}
                  whileHover={{ y: -8, color: "#bef264" }}
                  transition={{
                    type: "spring",
                    stiffness: 300,
                    damping: 18,
                    delay: i * 0.035,
                  }}
                >
                  {c === " " ? " " : c}
                </motion.span>
              ))}
          </h1>
          <motion.p
            className="mt-6 max-w-md text-lg leading-relaxed text-zinc-400"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5, duration: 0.5 }}
          >
            It&apos;s{" "}
            <Hl onGo={setTab} to="gym" color="#bef264">
              {gymToday.rest ? "a rest day" : `${gymToday.focus} day`}
            </Hl>
            {cycle && (
              <>
                , you&apos;re on{" "}
                <Hl onGo={setTab} to="cycle" color="#fb7185">
                  cycle day {cycle.day}
                </Hl>{" "}
                ({PHASE_INFO[cycle.phase].label.toLowerCase()})
              </>
            )}
            , with{" "}
            <Hl onGo={setTab} to="tasks" color="#22d3ee">
              {left === 0
                ? "nothing"
                : `${left} ${left === 1 ? "bubble" : "bubbles"}`}
            </Hl>{" "}
            left to pop
            {next ? (
              <>
                {" "}
                and{" "}
                <Hl onGo={setTab} to="deadlines" color="#fb923c">
                  {next.title}
                </Hl>{" "}
                {diffDays(today, next.due) < 0
                  ? "already blew up 💥"
                  : `blows ${relativeDays(diffDays(today, next.due)).toLowerCase()}`}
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
            activeColor="bg-white"
            activeTextColor="text-black"
            className="max-w-none [&>div:first-child>div]:bg-white/[0.06] [&>div:last-child]:border-white/[0.08] [&>div:last-child]:bg-zinc-950/70 [&>div:last-child]:backdrop-blur-xl"
          />
        </motion.div>
      </div>
    </main>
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
      className="rounded-md px-1 font-medium underline decoration-2 underline-offset-4 transition-colors hover:bg-white/5"
      style={{ color, textDecorationColor: `${color}66` }}
    >
      {children}
    </button>
  )
}

/** Slow drifting color blobs behind everything. */
function Aurora() {
  const blobs = [
    {
      c: "rgba(34,211,238,0.16)",
      x: ["-10%", "15%", "-10%"],
      y: ["-10%", "10%", "-10%"],
      s: "w-[38rem] h-[38rem] -left-40 -top-40",
      d: 22,
    },
    {
      c: "rgba(251,113,133,0.14)",
      x: ["10%", "-15%", "10%"],
      y: ["0%", "15%", "0%"],
      s: "w-[34rem] h-[34rem] -right-40 top-20",
      d: 26,
    },
    {
      c: "rgba(190,242,100,0.10)",
      x: ["0%", "20%", "0%"],
      y: ["10%", "-10%", "10%"],
      s: "w-[30rem] h-[30rem] left-1/3 -bottom-40",
      d: 30,
    },
  ]
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0">
      {blobs.map((b, i) => (
        <motion.div
          key={i}
          className={`absolute rounded-full blur-3xl ${b.s}`}
          style={{
            background: `radial-gradient(circle, ${b.c}, transparent 65%)`,
          }}
          animate={{ x: b.x, y: b.y }}
          transition={{ duration: b.d, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  )
}
