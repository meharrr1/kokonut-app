"use client"

import { motion } from "motion/react"
import { useEffect, useRef, useState } from "react"

import { Caption } from "@/components/dashboard/glow-scene"
import { Chip, TextInput } from "@/components/dashboard/ui"
import { Button } from "@/components/ui/button"
import { PHASE_INFO, cycleStatus, periodDays, type Phase } from "@/lib/cycle"
import {
  WEEKDAYS,
  addDays,
  diffDays,
  formatShort,
  fromISODate,
  relativeDays,
  weekdayIndex,
} from "@/lib/dates"
import {
  cycleHistory,
  cycleStats,
  cycleWindows,
  dayInfo,
  moodByPhase,
  symptomPatterns,
  type Windows,
} from "@/lib/insights"
import type { CycleSettings, Flow } from "@/lib/types"
import { EMPTY_LOG, type AppActions } from "@/lib/use-app-data"
import { cn } from "@/lib/utils"

const PHASE_GLOW: Record<Phase, string> = {
  menstrual: "rgba(251,113,133,0.35)",
  follicular: "rgba(196,181,253,0.28)",
  ovulatory: "rgba(253,224,71,0.3)",
  luteal: "rgba(167,139,250,0.3)",
}
const PHASE_COLOR: Record<Phase, string> = {
  menstrual: "#fb7185",
  follicular: "#c4b5fd",
  ovulatory: "#fde68a",
  luteal: "#a78bfa",
}
const FLOWS: Flow[] = ["none", "light", "medium", "heavy"]
const MOODS = [
  { e: "😊", l: "Good" },
  { e: "😐", l: "Okay" },
  { e: "😔", l: "Low" },
  { e: "😤", l: "Irritable" },
  { e: "😰", l: "Anxious" },
]
const MOOD_EMOJI = Object.fromEntries(MOODS.map((m) => [m.l, m.e]))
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

type View = "today" | "insights" | "history"
type CycleActions = Pick<
  AppActions,
  "logPeriodStart" | "removePeriodStart" | "updateDayLog"
>

export function CyclePanel({
  cycle,
  today,
  actions,
}: {
  cycle: CycleSettings
  today: string
  actions: CycleActions
}) {
  const [view, setView] = useState<View>("today")
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-center gap-1">
        {(["today", "insights", "history"] as const).map((v) => (
          <Chip key={v} active={view === v} onClick={() => setView(v)}>
            {v[0].toUpperCase() + v.slice(1)}
          </Chip>
        ))}
      </div>
      {view === "today" && (
        <TodayView cycle={cycle} today={today} actions={actions} />
      )}
      {view === "insights" && <InsightsView cycle={cycle} today={today} />}
      {view === "history" && <HistoryView cycle={cycle} today={today} />}
    </div>
  )
}

function TodayView({
  cycle,
  today,
  actions,
}: {
  cycle: CycleSettings
  today: string
  actions: CycleActions
}) {
  const status = cycleStatus(cycle, today)
  const [selected, setSelected] = useState(today)
  const log = { ...EMPTY_LOG, ...cycle.logs[selected] }
  const isStart = cycle.starts.includes(selected)
  const windows = status ? cycleWindows(status) : null
  const isToday = selected === today
  const selectedInfo = dayInfo(cycle, selected)

  return (
    <div className="flex flex-col gap-7">
      <div className="relative -mx-5 overflow-hidden pt-4 pb-2">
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

      {status && windows && (
        <>
          <Forecast status={status} windows={windows} today={today} />
          <StarStrip
            cycle={cycle}
            today={today}
            windows={windows}
            selected={selected}
            onSelect={setSelected}
          />
          {status.late && -status.daysUntilNext >= 3 && (
            <p className="mx-auto max-w-sm text-center text-xs text-amber-200/80">
              Your period is {-status.daysUntilNext} days later than usual.
              Stress, travel and illness can shift it; if there&apos;s any
              chance you could be pregnant, a test can give you certainty.
            </p>
          )}
          <p className="mx-auto max-w-sm text-center text-sm text-zinc-400">
            <span className="text-violet-200">✦ </span>
            {PHASE_INFO[status.phase].blurb}{" "}
            <span className="text-zinc-500">
              {PHASE_INFO[status.phase].gym}
            </span>
          </p>
        </>
      )}

      <div className="mx-auto flex w-full max-w-sm flex-col gap-5 text-center">
        <div>
          <Caption>
            {isToday ? "How are you today?" : `${formatShort(selected)}`}
            {selectedInfo && ` · day ${selectedInfo.day}`}
          </Caption>
          {!isToday && (
            <button
              type="button"
              onClick={() => setSelected(today)}
              className="-mt-2 text-xs text-zinc-500 underline-offset-2 hover:underline"
            >
              back to today
            </button>
          )}
        </div>
        <div className="flex justify-center">
          {isStart ? (
            <Button
              variant="ghost"
              className="rounded-full text-rose-300"
              onClick={() => actions.removePeriodStart(selected)}
            >
              Period started this day ✦ · remove
            </Button>
          ) : (
            <Button
              variant="outline"
              className="rounded-full border-rose-400/30 bg-transparent text-rose-200 hover:bg-rose-400/10"
              onClick={() => {
                actions.logPeriodStart(selected)
                if (log.flow === "none")
                  actions.updateDayLog(selected, { flow: "medium" })
              }}
              disabled={selected > today}
            >
              {isToday
                ? "My period started today"
                : "My period started this day"}
            </Button>
          )}
        </div>
        <div className="flex justify-center gap-3">
          {MOODS.map((m) => {
            const on = log.mood === m.l
            return (
              <motion.button
                key={m.l}
                type="button"
                aria-label={m.l}
                aria-pressed={on}
                onClick={() =>
                  actions.updateDayLog(selected, { mood: on ? null : m.l })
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
              onClick={() => actions.updateDayLog(selected, { flow: f })}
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
                actions.updateDayLog(selected, {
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
                  actions.updateDayLog(selected, {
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
        {!status && <PastStart today={today} onLog={actions.logPeriodStart} />}
      </div>
    </div>
  )
}

function PastStart({
  today,
  onLog,
}: {
  today: string
  onLog: (d: string) => void
}) {
  const [date, setDate] = useState(addDays(today, -14))
  return (
    <div className="flex items-center justify-center gap-2 text-xs text-zinc-500">
      Last period started on
      <TextInput
        type="date"
        aria-label="Period start date"
        className="w-32 text-center text-xs"
        max={today}
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <Chip onClick={() => date && onLog(date)}>Log</Chip>
    </div>
  )
}

/** The next things to expect, as a quiet line of chips. */
function Forecast({
  status,
  windows,
  today,
}: {
  status: NonNullable<ReturnType<typeof cycleStatus>>
  windows: Windows
  today: string
}) {
  const items: { text: string; color: string }[] = []
  const inRange = (a: string, b: string) => today >= a && today <= b
  if (inRange(windows.fertileStart, windows.fertileEnd)) {
    items.push({
      text:
        windows.ovulation === today
          ? "Ovulation likely today"
          : "In your fertile window",
      color: "#fde68a",
    })
  } else if (today < windows.fertileStart) {
    items.push({
      text: `Fertile window ${relativeDays(diffDays(today, windows.fertileStart)).toLowerCase()}`,
      color: "#fde68a",
    })
  }
  if (inRange(windows.pmsStart, windows.pmsEnd)) {
    items.push({ text: "PMS days: be gentle with yourself", color: "#c4b5fd" })
  } else if (today < windows.pmsStart && !status.late) {
    items.push({
      text: `PMS may start ${relativeDays(diffDays(today, windows.pmsStart)).toLowerCase()}`,
      color: "#c4b5fd",
    })
  }
  if (!items.length) return null
  return (
    <div className="flex flex-wrap justify-center gap-x-5 gap-y-1 text-xs">
      {items.map((i) => (
        <span key={i.text} style={{ color: i.color }}>
          ✦ {i.text}
        </span>
      ))}
    </div>
  )
}

function InsightsView({
  cycle,
  today,
}: {
  cycle: CycleSettings
  today: string
}) {
  const stats = cycleStats(cycle)
  const patterns = symptomPatterns(cycle, today)
  const moods = moodByPhase(cycle, today)
  const hasMood = moods.some((m) => m.days > 0)

  if (!cycle.starts.length) {
    return (
      <p className="py-16 text-center text-sm text-zinc-500">
        Log a period start and a few days of symptoms, and your patterns appear
        here.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="grid grid-cols-3 gap-2 text-center">
        <Stat value={stats.avgCycle} unit="days" label="Avg cycle" />
        <Stat value={stats.avgPeriod} unit="days" label="Avg period" />
        <Stat
          value={
            stats.shortest !== null ? `${stats.shortest}–${stats.longest}` : "–"
          }
          unit="days"
          label="Range"
        />
      </div>
      <p className="-mt-6 text-center text-sm text-zinc-400">
        {stats.regularity === "unknown"
          ? "Track two full cycles to learn how regular you are."
          : stats.regularity === "regular"
            ? `✦ Your cycles are regular: they vary by ${stats.longest! - stats.shortest!} days or less across ${stats.cyclesTracked} cycles.`
            : `✦ Your cycles vary by ${stats.longest! - stats.shortest!} days, which counts as irregular. Predictions will be rougher; worth mentioning to a doctor if it's new for you.`}
      </p>

      <div>
        <Caption>Symptom patterns</Caption>
        {patterns.length ? (
          <ul className="flex flex-col gap-3">
            {patterns.map((p) => (
              <li key={p.symptom} className="text-sm text-zinc-300">
                <span
                  className="font-medium"
                  style={{ color: PHASE_COLOR[p.phase] }}
                >
                  {p.symptom}
                </span>
                : usually{" "}
                {p.fromDay === p.toDay
                  ? `day ${p.fromDay}`
                  : `days ${p.fromDay}–${p.toDay}`}{" "}
                ({PHASE_INFO[p.phase].label.toLowerCase()}).{" "}
                <span className="text-zinc-500">
                  {p.nextIn === 0
                    ? "You're in that window now."
                    : p.nextIn !== null
                      ? `Next likely ${relativeDays(p.nextIn).toLowerCase()}.`
                      : ""}{" "}
                  Logged {p.count}×.
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-zinc-500">
            Log a symptom on at least two days and its pattern appears here.
          </p>
        )}
      </div>

      <div>
        <Caption>Mood & energy by phase</Caption>
        {hasMood ? (
          <div className="grid grid-cols-4 gap-2 text-center">
            {moods.map((m) => (
              <div key={m.phase} className="flex flex-col items-center gap-2">
                <div className="relative flex h-24 w-full items-end justify-center">
                  <motion.div
                    className="w-6 rounded-full"
                    style={{
                      background: PHASE_COLOR[m.phase],
                      boxShadow: `0 0 18px ${PHASE_COLOR[m.phase]}80`,
                    }}
                    initial={{ height: 0 }}
                    animate={{ height: `${((m.avgEnergy ?? 0) / 5) * 100}%` }}
                    transition={{ type: "spring", stiffness: 120, damping: 16 }}
                  />
                </div>
                <span className="text-xl">
                  {m.topMood ? MOOD_EMOJI[m.topMood] : "·"}
                </span>
                <span className="text-[10px] tracking-widest text-zinc-500 uppercase">
                  {PHASE_INFO[m.phase].label}
                </span>
                <span className="text-xs text-zinc-600">
                  {m.avgEnergy !== null ? `energy ${m.avgEnergy}` : "no data"}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-zinc-500">
            Log mood and energy for a few days to compare your phases.
          </p>
        )}
      </div>
      <p className="text-center text-[11px] text-zinc-600">
        Estimates from your own logs, not medical advice.
      </p>
    </div>
  )
}

function Stat({
  value,
  unit,
  label,
}: {
  value: React.ReactNode
  unit: string
  label: string
}) {
  return (
    <div>
      <p className="text-3xl font-semibold tracking-tight text-zinc-100 tabular-nums">
        {value}
      </p>
      <p className="text-xs text-zinc-500">{unit}</p>
      <p className="mt-1 text-[10px] tracking-widest text-zinc-600 uppercase">
        {label}
      </p>
    </div>
  )
}

/** Every logged cycle as a row of dots: period days rose, the rest quiet. */
function HistoryView({
  cycle,
  today,
}: {
  cycle: CycleSettings
  today: string
}) {
  const history = cycleHistory(cycle).reverse()
  if (!history.length) {
    return (
      <p className="py-16 text-center text-sm text-zinc-500">
        No cycles logged yet.
      </p>
    )
  }
  return (
    <ul className="flex flex-col gap-4">
      {history.map((c, idx) => {
        const len = c.length ?? diffDays(c.start, today) + 1
        const ovulation = c.length ? c.length - 14 : null
        return (
          <motion.li
            key={c.start}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: idx * 0.05 }}
          >
            <div className="mb-1.5 flex justify-between text-xs">
              <span className="text-zinc-400">
                {formatShort(c.start)}
                {c.length === null && (
                  <span className="text-zinc-600"> · now</span>
                )}
              </span>
              <span className="text-zinc-500 tabular-nums">
                {c.length ? `${c.length} days` : `day ${len}`} · period{" "}
                {c.periodLength}d
              </span>
            </div>
            <div className="flex flex-wrap gap-[3px]">
              {Array.from({ length: len }, (_, i) => {
                const day = i + 1
                return (
                  <span
                    key={i}
                    className={cn(
                      "size-1.5 rounded-full",
                      day <= c.periodLength
                        ? "bg-rose-400 shadow-[0_0_6px_rgba(251,113,133,0.8)]"
                        : day === ovulation
                          ? "bg-amber-200 shadow-[0_0_6px_rgba(253,230,138,0.8)]"
                          : "bg-zinc-700"
                    )}
                  />
                )
              })}
            </div>
          </motion.li>
        )
      })}
    </ul>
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

/** A swipeable strip of days drawn as stars, centred on today. Tap to pick a day. */
function StarStrip({
  cycle,
  today,
  windows,
  selected,
  onSelect,
}: {
  cycle: CycleSettings
  today: string
  windows: Windows
  selected: string
  onSelect: (d: string) => void
}) {
  const from = addDays(today, -21)
  const days = Array.from({ length: 50 }, (_, i) => addDays(from, i))
  const { logged, predicted } = periodDays(cycle, days.at(-1)!)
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
    <div>
      <div
        ref={ref}
        className="-mx-5 flex snap-x [scrollbar-width:none] gap-1 overflow-x-auto px-5 pb-2"
      >
        {days.map((d) => {
          const isToday = d === today
          const isSel = d === selected
          const fertile = d >= windows.fertileStart && d <= windows.fertileEnd
          const kind = logged.has(d)
            ? "period"
            : predicted.has(d)
              ? "predicted"
              : d === windows.ovulation
                ? "ovulation"
                : fertile
                  ? "fertile"
                  : "plain"
          const hasLog =
            !!cycle.logs[d] &&
            (cycle.logs[d].symptoms.length > 0 ||
              cycle.logs[d].mood ||
              cycle.logs[d].energy !== null)
          return (
            <button
              key={d}
              type="button"
              data-today={isToday ? "" : undefined}
              onClick={() => onSelect(d)}
              aria-label={`${formatShort(d)}${isSel ? ", selected" : ""}`}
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
                {isSel && (
                  <motion.span
                    layoutId="star-selected"
                    className="absolute inset-0 rounded-full bg-white/15"
                    transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  />
                )}
                <span
                  className={cn(
                    "relative leading-none transition-all",
                    kind === "period" &&
                      "text-xl text-rose-400 drop-shadow-[0_0_8px_rgba(251,113,133,0.9)]",
                    kind === "predicted" &&
                      "text-xl text-transparent [-webkit-text-stroke:1px_rgba(251,113,133,0.8)]",
                    kind === "ovulation" &&
                      "text-xl text-amber-200 drop-shadow-[0_0_10px_rgba(253,230,138,1)]",
                    kind === "fertile" && "text-base text-amber-200/70",
                    kind === "plain" && "text-sm text-zinc-500",
                    d < today && !isSel && "opacity-40",
                    isToday && "scale-125 opacity-100 brightness-150"
                  )}
                >
                  ✦
                </span>
              </span>
              <span
                className={cn(
                  "text-[11px] tabular-nums",
                  isToday || isSel
                    ? "font-semibold text-white"
                    : "text-zinc-500"
                )}
              >
                {fromISODate(d).getDate()}
              </span>
              <span
                className={cn(
                  "size-1 rounded-full",
                  hasLog ? "bg-violet-300" : "bg-transparent"
                )}
              />
            </button>
          )
        })}
      </div>
      <div className="mt-1 flex flex-wrap justify-center gap-x-4 gap-y-1 text-[10px] text-zinc-500">
        <span>
          <span className="text-rose-400">✦</span> period
        </span>
        <span>
          <span className="text-transparent [-webkit-text-stroke:1px_rgba(251,113,133,0.8)]">
            ✦
          </span>{" "}
          predicted
        </span>
        <span>
          <span className="text-amber-200/70">✦</span> fertile
        </span>
        <span>
          <span className="text-amber-200">✦</span> ovulation
        </span>
        <span>
          <span className="text-violet-300">•</span> logged
        </span>
      </div>
    </div>
  )
}
