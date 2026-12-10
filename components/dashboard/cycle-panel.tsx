"use client"

import { motion } from "motion/react"
import { useEffect, useRef, useState } from "react"

import { Caption } from "@/components/dashboard/glow-scene"
import { Chip, TextInput } from "@/components/dashboard/ui"
import { Button } from "@/components/ui/button"
import {
  PHASE_INFO,
  cycleStatus,
  periodDays,
  phaseForDay,
  type Phase,
} from "@/lib/cycle"
import {
  WEEKDAYS,
  addDays,
  diffDays,
  formatShort,
  fromISODate,
  relativeDays,
  weekdayIndex,
} from "@/lib/dates"
import type { CycleSettings, Flow } from "@/lib/types"
import { EMPTY_LOG, type AppActions } from "@/lib/use-app-data"
import { cn } from "@/lib/utils"

const PHASE_GLOW: Record<Phase, string> = {
  menstrual: "rgba(251,113,133,0.35)",
  follicular: "rgba(196,181,253,0.28)",
  ovulatory: "rgba(253,224,71,0.3)",
  luteal: "rgba(167,139,250,0.3)",
}
const FLOWS: Flow[] = ["none", "light", "medium", "heavy"]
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

/** Fixed pseudo-random stars so the sky doesn't reshuffle on every render. */
const STARS = Array.from({ length: 60 }, (_, i) => {
  const r = (n: number) =>
    (((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1) + 1) % 1
  return {
    x: r(1) * 100,
    y: r(2) * 100,
    s: 0.5 + r(3) * 1.6,
    d: 2 + r(4) * 4,
    o: r(5) * 3,
  }
})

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
    <div className="flex flex-col gap-7">
      <div className="relative -mx-5 -mt-5 overflow-hidden rounded-t-2xl pt-8 pb-4">
        <Starfield />
        <div className="relative flex flex-col items-center text-center">
          {status ? (
            <>
              <Moon
                lit={illumination(status.day, status.cycleLength)}
                glow={PHASE_GLOW[status.phase]}
              />
              <p className="mt-6 text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
                {PHASE_INFO[status.phase].label} phase
              </p>
              <p className="mt-1 text-5xl font-semibold tracking-tight text-zinc-100">
                Day {status.day}
              </p>
              <p
                className={cn(
                  "mt-2 text-sm",
                  status.late ? "text-amber-300" : "text-zinc-500"
                )}
              >
                {status.late
                  ? `Period is ${-status.daysUntilNext} days late`
                  : `Period ${relativeDays(status.daysUntilNext).toLowerCase()} · ${formatShort(status.nextStart)}`}
              </p>
            </>
          ) : (
            <>
              <Moon lit={0.15} glow="rgba(196,181,253,0.25)" />
              <p className="mt-6 text-3xl font-semibold text-zinc-100">
                Your sky is empty
              </p>
              <p className="mt-2 max-w-xs text-sm text-zinc-500">
                Log when your last period started and your cycle appears.
              </p>
            </>
          )}
        </div>
      </div>

      {status && <StarStrip cycle={cycle} today={today} />}

      {status && (
        <p className="mx-auto max-w-sm text-center text-sm text-zinc-400">
          <span className="text-violet-200">✦ </span>
          {PHASE_INFO[status.phase].blurb}{" "}
          <span className="text-zinc-500">{PHASE_INFO[status.phase].gym}</span>
        </p>
      )}

      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          variant="outline"
          className="rounded-full border-rose-400/30 bg-transparent text-rose-200 hover:bg-rose-400/10"
          onClick={() => actions.logPeriodStart(today)}
          disabled={cycle.starts.includes(today)}
        >
          {cycle.starts.includes(today)
            ? "Logged today ✦"
            : "My period started today"}
        </Button>
        <span className="text-xs text-zinc-600">or on</span>
        <TextInput
          type="date"
          aria-label="Period start date"
          className="w-32 text-center text-xs"
          max={today}
          value={pastDate}
          onChange={(e) => setPastDate(e.target.value)}
        />
        <Chip onClick={() => pastDate && actions.logPeriodStart(pastDate)}>
          Log
        </Chip>
      </div>

      <div className="mx-auto flex w-full max-w-sm flex-col gap-5 text-center">
        <Caption>How are you today?</Caption>
        <div className="-mt-3 flex justify-center gap-3">
          {MOODS.map((m) => {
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
                animate={{
                  scale: on ? 1.3 : 1,
                  opacity: log.mood && !on ? 0.35 : 1,
                }}
                whileTap={{ scale: 0.85 }}
                className={cn(
                  "grid size-10 place-items-center rounded-full text-2xl",
                  on && "shadow-[0_0_24px_rgba(196,181,253,0.45)]"
                )}
              >
                {m.e}
              </motion.button>
            )
          })}
        </div>
        <Row label="Flow">
          {FLOWS.map((f) => (
            <Chip
              key={f}
              active={log.flow === f}
              onClick={() => actions.updateDayLog(today, { flow: f })}
            >
              {f[0].toUpperCase() + f.slice(1)}
            </Chip>
          ))}
        </Row>
        <Row label="Energy">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              aria-label={`Energy ${n} of 5`}
              aria-pressed={log.energy === n}
              onClick={() =>
                actions.updateDayLog(today, {
                  energy: log.energy === n ? null : n,
                })
              }
              className={cn(
                "px-1 text-lg transition-all",
                log.energy !== null && n <= log.energy
                  ? "text-amber-200 drop-shadow-[0_0_6px_rgba(253,230,138,0.8)]"
                  : "text-zinc-700 hover:text-zinc-500"
              )}
            >
              ✦
            </button>
          ))}
        </Row>
        <Row label="Symptoms">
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
        </Row>
      </div>
    </div>
  )
}

function Row({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <p className="mb-1.5 text-[10px] tracking-widest text-zinc-600 uppercase">
        {label}
      </p>
      <div className="flex flex-wrap justify-center gap-1">{children}</div>
    </div>
  )
}

/** 0 = new moon (period), 1 = full moon (ovulation), back to 0 at cycle end. */
function illumination(day: number, length: number) {
  const ovulation = length - 14
  const t =
    day <= ovulation
      ? day / ovulation
      : 1 - (day - ovulation) / (length - ovulation)
  return Math.max(0.06, Math.min(1, t))
}

function Starfield() {
  return (
    <div aria-hidden="true" className="absolute inset-0">
      {STARS.map((s, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full bg-white"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: s.s, height: s.s }}
          animate={{ opacity: [0.15, 0.9, 0.15] }}
          transition={{
            duration: s.d,
            delay: s.o,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  )
}

/** A glowing moon; `lit` is how much of it is illuminated (0-1). */
function Moon({ lit, glow }: { lit: number; glow: string }) {
  // The shadow is a circle slid sideways: fully covering at 0, gone at 1.
  const shift = lit * 2 * 50
  return (
    <div className="relative grid size-40 place-items-center">
      <motion.div
        className="absolute size-72 rounded-full"
        style={{
          background: `radial-gradient(circle, ${glow}, transparent 62%)`,
        }}
        animate={{ scale: [0.9, 1.08, 0.9], opacity: [0.7, 1, 0.7] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      />
      <svg viewBox="0 0 100 100" className="relative size-32">
        <defs>
          <radialGradient id="moon-surface" cx="40%" cy="35%">
            <stop offset="0%" stopColor="#fff7ed" />
            <stop offset="70%" stopColor="#e9d5ff" />
            <stop offset="100%" stopColor="#c4b5fd" />
          </radialGradient>
          <clipPath id="moon-clip">
            <circle cx="50" cy="50" r="48" />
          </clipPath>
        </defs>
        <circle cx="50" cy="50" r="48" fill="url(#moon-surface)" />
        <circle cx="38" cy="40" r="7" fill="#000" opacity="0.06" />
        <circle cx="62" cy="62" r="10" fill="#000" opacity="0.05" />
        <circle cx="64" cy="34" r="4" fill="#000" opacity="0.06" />
        <g clipPath="url(#moon-clip)">
          <motion.circle
            cy="50"
            r="50"
            fill="#05030a"
            opacity="0.92"
            initial={{ cx: 50 }}
            animate={{ cx: 50 - shift }}
            transition={{ duration: 1.6, ease: [0.23, 1, 0.32, 1] }}
          />
        </g>
      </svg>
    </div>
  )
}

/** A swipeable strip of days drawn as stars, centred on today. */
function StarStrip({ cycle, today }: { cycle: CycleSettings; today: string }) {
  const from = addDays(today, -10)
  const days = Array.from({ length: 36 }, (_, i) => addDays(from, i))
  const { logged, predicted } = periodDays(cycle, days.at(-1)!)
  const status = cycleStatus(cycle, today)!
  const ref = useRef<HTMLDivElement>(null)

  // Centre today. Set scrollLeft directly: scrollIntoView would also move
  // the sliding tab track that contains this strip.
  useEffect(() => {
    const strip = ref.current
    const el = strip?.querySelector<HTMLElement>("[data-today]")
    if (strip && el) {
      const offset =
        el.getBoundingClientRect().left -
        strip.getBoundingClientRect().left +
        strip.scrollLeft
      strip.scrollLeft = offset - strip.clientWidth / 2 + el.offsetWidth / 2
    }
  }, [])

  return (
    <div
      ref={ref}
      className="-mx-5 flex snap-x [scrollbar-width:none] gap-1 overflow-x-auto px-5 pb-2"
    >
      {days.map((d) => {
        const n = diffDays(status.lastStart, d)
        const day =
          (((n % status.cycleLength) + status.cycleLength) %
            status.cycleLength) +
          1
        const phase = phaseForDay(day, status.cycleLength, cycle.periodLength)
        const isToday = d === today
        const kind = logged.has(d)
          ? "period"
          : predicted.has(d)
            ? "predicted"
            : phase === "ovulatory"
              ? "peak"
              : "plain"
        return (
          <div
            key={d}
            data-today={isToday ? "" : undefined}
            className="flex w-11 shrink-0 snap-center flex-col items-center gap-1.5"
          >
            <span
              className={cn(
                "text-[10px]",
                isToday ? "text-zinc-200" : "text-zinc-600"
              )}
            >
              {WEEKDAYS[weekdayIndex(d)][0]}
            </span>
            <span className="relative grid size-9 place-items-center">
              {isToday && (
                <motion.span
                  className="absolute inset-0 rounded-full bg-white/15"
                  animate={{ scale: [1, 1.25, 1], opacity: [0.6, 0.2, 0.6] }}
                  transition={{ duration: 3, repeat: Infinity }}
                />
              )}
              <span
                className={cn(
                  "leading-none transition-all",
                  kind === "period" &&
                    "text-xl text-rose-400 drop-shadow-[0_0_8px_rgba(251,113,133,0.9)]",
                  kind === "predicted" &&
                    "text-xl text-transparent [-webkit-text-stroke:1px_rgba(251,113,133,0.8)]",
                  kind === "peak" &&
                    "text-lg text-amber-200 drop-shadow-[0_0_8px_rgba(253,230,138,0.8)]",
                  kind === "plain" && "text-sm text-zinc-500",
                  d < today && "opacity-40",
                  isToday && "scale-125 opacity-100 brightness-150"
                )}
              >
                ✦
              </span>
            </span>
            <span
              className={cn(
                "text-[11px] tabular-nums",
                isToday ? "font-semibold text-white" : "text-zinc-500"
              )}
            >
              {fromISODate(d).getDate()}
            </span>
          </div>
        )
      })}
    </div>
  )
}
