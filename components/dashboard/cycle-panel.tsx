"use client"

import { Droplet, Dumbbell } from "lucide-react"
import { motion } from "motion/react"
import { useState } from "react"

import { RollingText } from "@/components/dashboard/motion"
import { Chip, TextInput } from "@/components/dashboard/ui"
import { Button } from "@/components/ui/button"
import {
  PHASE_INFO,
  cycleStatus,
  phaseForDay,
  type CycleStatus,
  type Phase,
} from "@/lib/cycle"
import { formatShort, relativeDays } from "@/lib/dates"
import type { CycleSettings, Flow } from "@/lib/types"
import { EMPTY_LOG, type AppActions } from "@/lib/use-app-data"
import { cn } from "@/lib/utils"

const PHASE_COLOR: Record<Phase, string> = {
  menstrual: "#fb7185",
  follicular: "#f9a8d4",
  ovulatory: "#fcd34d",
  luteal: "#a78bfa",
}
const FLOWS: Flow[] = ["none", "light", "medium", "heavy"]
const FLOW_LEVEL: Record<Flow, number> = {
  none: 0,
  light: 0.3,
  medium: 0.6,
  heavy: 0.9,
}
const MOODS = [
  { e: "😊", l: "Good" },
  { e: "😐", l: "Okay" },
  { e: "😔", l: "Low" },
  { e: "😤", l: "Irritable" },
  { e: "😰", l: "Anxious" },
]
const SYMPTOMS = [
  "Cramps",
  "Bloating",
  "Headache",
  "Back pain",
  "Tender breasts",
  "Acne",
  "Cravings",
  "Fatigue",
]

export function CyclePanel({
  cycle,
  today,
  actions,
}: {
  cycle: CycleSettings
  today: string
  actions: Pick<AppActions, "logPeriodStart" | "updateDayLog">
}) {
  const status = cycleStatus(cycle, today)
  const log = { ...EMPTY_LOG, ...cycle.logs[today] }
  const [pastDate, setPastDate] = useState(today)

  return (
    <div className="flex flex-col gap-6">
      {status ? (
        <Orbit status={status} periodLength={cycle.periodLength} />
      ) : (
        <div className="grid place-items-center py-6 text-center">
          <motion.div
            className="mb-4 size-24 rounded-full border border-dashed border-rose-400/40"
            animate={{ rotate: 360 }}
            transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          />
          <p className="text-sm text-zinc-400">
            Tell me when your last period started and your orbit appears.
          </p>
        </div>
      )}

      {status && (
        <div className="flex gap-3 rounded-2xl border border-rose-400/20 bg-rose-400/[0.05] p-4 text-sm">
          <Dumbbell className="mt-0.5 size-4 shrink-0 text-rose-300" />
          <p className="text-zinc-400">
            <span className="font-medium text-rose-200">
              {PHASE_INFO[status.phase].label}:{" "}
            </span>
            {PHASE_INFO[status.phase].gym}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          onClick={() => actions.logPeriodStart(today)}
          disabled={cycle.starts.includes(today)}
        >
          <Droplet className="text-rose-400" />
          {cycle.starts.includes(today)
            ? "Logged today"
            : "Period started today"}
        </Button>
        <span className="text-xs text-zinc-600">or on</span>
        <TextInput
          type="date"
          aria-label="Period start date"
          className="w-40"
          max={today}
          value={pastDate}
          onChange={(e) => setPastDate(e.target.value)}
        />
        <Button
          variant="ghost"
          onClick={() => pastDate && actions.logPeriodStart(pastDate)}
        >
          Log
        </Button>
      </div>

      <div className="grid gap-6 sm:grid-cols-[auto_1fr]">
        <FlowVessel
          flow={log.flow}
          onChange={(flow) => actions.updateDayLog(today, { flow })}
        />
        <div className="flex flex-col gap-5">
          <div>
            <Label>Mood</Label>
            <div className="flex gap-2">
              {MOODS.map((m, i) => {
                const on = log.mood === m.l
                return (
                  <motion.button
                    key={m.l}
                    type="button"
                    aria-label={m.l}
                    aria-pressed={on}
                    onClick={() =>
                      actions.updateDayLog(today, { mood: on ? null : m.l })
                    }
                    animate={{ y: on ? -6 : [0, -4, 0], scale: on ? 1.35 : 1 }}
                    transition={
                      on
                        ? { type: "spring", stiffness: 400, damping: 15 }
                        : {
                            duration: 2.4 + i * 0.3,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }
                    }
                    whileTap={{ scale: 0.8 }}
                    className={cn(
                      "grid size-11 place-items-center rounded-full text-2xl transition-[filter,opacity]",
                      on
                        ? "bg-rose-400/20 shadow-[0_0_20px_rgba(251,113,133,0.4)]"
                        : log.mood
                          ? "opacity-40 grayscale"
                          : ""
                    )}
                  >
                    {m.e}
                  </motion.button>
                )
              })}
            </div>
          </div>
          <div>
            <Label>Energy</Label>
            <div className="flex h-12 items-end gap-1.5">
              {[1, 2, 3, 4, 5].map((n) => (
                <motion.button
                  key={n}
                  type="button"
                  aria-label={`Energy ${n} of 5`}
                  aria-pressed={log.energy === n}
                  onClick={() =>
                    actions.updateDayLog(today, {
                      energy: log.energy === n ? null : n,
                    })
                  }
                  className="w-7 rounded-md"
                  initial={false}
                  animate={{
                    height: `${20 + n * 16}%`,
                    backgroundColor:
                      log.energy !== null && n <= log.energy
                        ? "#fbbf24"
                        : "rgba(255,255,255,0.08)",
                    boxShadow:
                      log.energy !== null && n <= log.energy
                        ? "0 0 14px rgba(251,191,36,0.45)"
                        : "0 0 0 rgba(0,0,0,0)",
                  }}
                  transition={{ delay: n * 0.03 }}
                  whileTap={{ scaleY: 0.9 }}
                />
              ))}
            </div>
          </div>
          <div>
            <Label>Symptoms</Label>
            <div className="flex flex-wrap gap-1.5">
              {SYMPTOMS.map((s) => {
                const on = log.symptoms.includes(s)
                return (
                  <Chip
                    key={s}
                    active={on}
                    onClick={() =>
                      actions.updateDayLog(today, {
                        symptoms: on
                          ? log.symptoms.filter((x) => x !== s)
                          : [...log.symptoms, s],
                      })
                    }
                  >
                    {s}
                  </Chip>
                )
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2 text-[11px] tracking-widest text-zinc-600 uppercase">
      {children}
    </p>
  )
}

/** The whole cycle as a ring of days, with a glowing orb at today. */
function Orbit({
  status,
  periodLength,
}: {
  status: CycleStatus
  periodLength: number
}) {
  const n = status.cycleLength
  const R = 120
  const C = 150
  const pos = (day: number, r = R) => {
    const a = ((day - 1) / n) * Math.PI * 2 - Math.PI / 2
    return { x: C + Math.cos(a) * r, y: C + Math.sin(a) * r }
  }
  const today = pos(Math.min(status.day, n))

  return (
    <div className="relative mx-auto w-full max-w-[300px]">
      <svg viewBox="0 0 300 300" className="w-full overflow-visible">
        <defs>
          <radialGradient id="orb">
            <stop offset="0%" stopColor="#fff" />
            <stop offset="45%" stopColor={PHASE_COLOR[status.phase]} />
            <stop
              offset="100%"
              stopColor={PHASE_COLOR[status.phase]}
              stopOpacity="0"
            />
          </radialGradient>
        </defs>
        {Array.from({ length: n }, (_, i) => {
          const day = i + 1
          const p = pos(day)
          const phase = phaseForDay(day, n, periodLength)
          const past = day < status.day
          return (
            <motion.circle
              key={day}
              cx={p.x}
              cy={p.y}
              fill={PHASE_COLOR[phase]}
              initial={{ r: 0, opacity: 0 }}
              animate={{
                r: phase === "menstrual" ? 5 : 3.5,
                opacity: past ? 0.25 : 0.9,
              }}
              transition={{ delay: i * 0.015, type: "spring", stiffness: 300 }}
            />
          )
        })}
        {/* Next period marker at the top. */}
        <text
          x={C}
          y={C - R - 16}
          textAnchor="middle"
          className="fill-rose-300 text-[10px]"
        >
          next ↓
        </text>
        <motion.circle
          cx={today.x}
          cy={today.y}
          fill="url(#orb)"
          animate={{ r: [16, 22, 16] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: "easeInOut" }}
        />
        <circle cx={today.x} cy={today.y} r="5" fill="#fff" />
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>
          <p className="text-[11px] tracking-widest text-zinc-500 uppercase">
            Day
          </p>
          <p
            className="text-6xl font-semibold tabular-nums"
            style={{ color: PHASE_COLOR[status.phase] }}
          >
            <RollingText value={status.day} />
          </p>
          <p className="text-sm text-zinc-300">
            {PHASE_INFO[status.phase].label}
          </p>
          <p
            className={cn(
              "mt-1 text-xs",
              status.late ? "text-amber-300" : "text-zinc-500"
            )}
          >
            {status.late
              ? `Period ${-status.daysUntilNext}d late`
              : `Period ${relativeDays(status.daysUntilNext).toLowerCase()} · ${formatShort(status.nextStart)}`}
          </p>
        </div>
      </div>
    </div>
  )
}

/** A glass vessel whose liquid level shows today's flow. Tap to change. */
function FlowVessel({
  flow,
  onChange,
}: {
  flow: Flow
  onChange: (f: Flow) => void
}) {
  const level = FLOW_LEVEL[flow]
  const next = FLOWS[(FLOWS.indexOf(flow) + 1) % FLOWS.length]
  return (
    <div className="flex flex-col items-center gap-2">
      <Label>Flow</Label>
      <motion.button
        type="button"
        onClick={() => onChange(next)}
        aria-label={`Flow: ${flow}. Tap for ${next}`}
        whileTap={{ scale: 0.95 }}
        className="relative h-36 w-24 overflow-hidden rounded-t-xl rounded-b-[2.5rem] border border-white/15 bg-white/[0.03]"
      >
        <motion.div
          className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-rose-700 to-rose-400"
          initial={false}
          animate={{ height: `${level * 100}%` }}
          transition={{ type: "spring", stiffness: 120, damping: 14 }}
        >
          {/* Wave on the surface. */}
          <motion.svg
            viewBox="0 0 200 20"
            preserveAspectRatio="none"
            className="absolute -top-2.5 left-0 h-3 w-[200%] fill-rose-400"
            animate={{ x: ["0%", "-50%"] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: "linear" }}
          >
            <path d="M0 10 Q 25 0 50 10 T 100 10 T 150 10 T 200 10 V20 H0Z" />
          </motion.svg>
        </motion.div>
        <span className="relative text-xs font-medium text-white capitalize mix-blend-difference">
          {flow}
        </span>
      </motion.button>
    </div>
  )
}
