"use client"

import {
  Brain,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  HeartPulse,
} from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useId, useState } from "react"

import {
  HormoneStrip,
  Mono,
  MoonGlyph,
  PhaseOrb,
  PhaseRing,
  Starfield,
} from "@/components/dashboard/cycle-visuals"
import { TextInput } from "@/components/dashboard/ui"
import { PHASE_INFO, cycleStatus, periodDays, type Phase } from "@/lib/cycle"
import {
  addDays,
  diffDays,
  formatShort,
  fromISODate,
  relativeDays,
  toISODate,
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
import { PHASE_NAME, dayColor, moonPhaseFor, smoothPath } from "@/lib/spectrum"
import { usePalette } from "@/lib/palette"
import type { CycleSettings, Flow } from "@/lib/types"
import { EMPTY_LOG, type AppActions } from "@/lib/use-app-data"
import { cn } from "@/lib/utils"

const PHASES: Phase[] = ["menstrual", "follicular", "ovulatory", "luteal"]
const FLOWS: { id: Flow; label: string; fill: number }[] = [
  { id: "none", label: "None", fill: 0 },
  { id: "light", label: "Light", fill: 0.35 },
  { id: "medium", label: "Medium", fill: 0.62 },
  { id: "heavy", label: "Heavy", fill: 0.9 },
]
/** Each mood borrows a phase's colours, so moods follow the palette. */
const MOODS: { id: string; phase: Phase; flip?: boolean }[] = [
  { id: "Good", phase: "follicular", flip: true },
  { id: "Calm", phase: "ovulatory" },
  { id: "Low", phase: "luteal" },
  { id: "Irritable", phase: "menstrual" },
  { id: "Anxious", phase: "luteal", flip: true },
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

type View = "today" | "insights" | "calendar"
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
    <div className="relative flex flex-col gap-8 overflow-hidden rounded-[2rem] bg-night bg-[radial-gradient(120%_50%_at_15%_0%,var(--k-haze),transparent_70%)] px-5 pt-5 pb-10 ring-1 ring-white/[0.06]">
      <Starfield />
      <div className="relative mx-auto flex gap-1 rounded-full bg-white/[0.04] p-1">
        {(["today", "insights", "calendar"] as const).map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setView(v)}
            className={cn(
              "relative rounded-full px-4 py-1.5 font-label text-[10px] font-bold tracking-[0.2em] uppercase transition-colors",
              view === v ? "text-night" : "text-cream/55 hover:text-cream"
            )}
          >
            {view === v && (
              <motion.span
                layoutId="cycle-view"
                className="absolute inset-0 rounded-full bg-cream"
                transition={{ type: "spring", stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative">{v}</span>
          </button>
        ))}
      </div>
      <div className="relative">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -8, filter: "blur(6px)" }}
            transition={{ duration: 0.3 }}
          >
            {view === "today" && (
              <TodayView cycle={cycle} today={today} actions={actions} />
            )}
            {view === "insights" && (
              <InsightsView cycle={cycle} today={today} />
            )}
            {view === "calendar" && (
              <CalendarView cycle={cycle} today={today} />
            )}
          </motion.div>
        </AnimatePresence>
      </div>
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
  const pal = usePalette()
  const status = cycleStatus(cycle, today)
  const [selected, setSelected] = useState(today)
  const windows = status ? cycleWindows(status) : null
  const info = dayInfo(cycle, selected)
  const { logged, predicted } = periodDays(cycle, addDays(today, 40))

  if (!status || !windows) {
    return (
      <div className="flex flex-col items-center gap-8 text-center">
        <EmptyRing />
        <p className="max-w-xs text-sm text-cream/60">
          Log when your last period started and your sky fills in: phases,
          predictions and patterns, all from your own data.
        </p>
        <PastStart today={today} onLog={actions.logPeriodStart} />
        <LogSection
          cycle={cycle}
          today={today}
          selected={today}
          onBack={() => {}}
          actions={actions}
        />
      </div>
    )
  }

  const phase = info?.phase ?? status.phase
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col items-center gap-5">
        <PhaseRing
          status={status}
          cycle={cycle}
          selected={selected}
          onSelect={setSelected}
        />
        <Mono className="text-cream/50">
          Next period · {formatShort(status.nextStart)}
        </Mono>
        <Forecast status={status} windows={windows} today={today} />
      </div>

      <div className="flex flex-col gap-4">
        <HormoneStrip
          cycle={cycle}
          today={today}
          selected={selected}
          onSelect={setSelected}
          logged={logged}
          predicted={predicted}
        />
        <div className="grid grid-cols-4 gap-1.5">
          {PHASES.map((p) => {
            const on = p === phase
            const [a, b] = pal.phase[p]
            return (
              <span
                key={p}
                className={cn(
                  "truncate rounded-full px-1 py-1.5 text-center font-label text-[9px] font-bold tracking-[0.06em] uppercase transition-all duration-500 sm:text-[10px] sm:tracking-[0.15em]",
                  on ? "text-night" : "bg-haze/70 text-cream/50"
                )}
                style={
                  on
                    ? {
                        background: `linear-gradient(90deg, ${a}, ${b})`,
                        boxShadow: `0 0 20px ${a}66`,
                      }
                    : undefined
                }
              >
                {PHASE_NAME[p]}
              </span>
            )
          })}
        </div>
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={selected}
          className="mx-auto max-w-sm text-center"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.25 }}
        >
          <Mono>
            {selected === today ? "" : `${formatShort(selected)} · `}Cycle day{" "}
            {info?.day ?? "–"} of {info?.length ?? status.cycleLength}
          </Mono>
          <p className="mt-4 text-lg leading-relaxed text-cream/90">
            {PHASE_INFO[phase].quip}
          </p>
        </motion.div>
      </AnimatePresence>

      {status.late && -status.daysUntilNext >= 3 && (
        <p className="mx-auto max-w-sm rounded-2xl bg-haze/60 p-4 text-center text-sm text-cream/70">
          Your period is {-status.daysUntilNext} days later than usual. Stress,
          travel and illness can shift it; if there&apos;s any chance you could
          be pregnant, a test gives you certainty.
        </p>
      )}

      <PhaseCard phase={status.phase} />

      <LogSection
        cycle={cycle}
        today={today}
        selected={selected}
        onBack={() => setSelected(today)}
        actions={actions}
      />
    </div>
  )
}

function EmptyRing() {
  const pal = usePalette()
  const len = 28
  return (
    <div className="relative mx-auto aspect-square w-full max-w-[300px]">
      <svg viewBox="-160 -160 320 320" className="absolute inset-0 size-full">
        {Array.from({ length: len }, (_, i) => {
          const a = -Math.PI / 2 - (2 * Math.PI * i) / len
          return (
            <motion.g
              key={i}
              style={{ x: 128 * Math.cos(a), y: 128 * Math.sin(a) }}
              initial={{ opacity: 0 }}
              animate={{ opacity: 0.5 }}
              transition={{ delay: i * 0.03 }}
            >
              <MoonGlyph
                r={8}
                phase={moonPhaseFor(i + 1, len)}
                color={dayColor(i + 1, len, 5, pal.phase)}
                dim
              />
            </motion.g>
          )
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>
          <Mono>Your sky</Mono>
          <p className="mt-2 font-display text-4xl font-medium text-cream">
            Begins here
          </p>
        </div>
      </div>
    </div>
  )
}

/** The next things to expect, as small glowing pills. */
function Forecast({
  status,
  windows,
  today,
}: {
  status: NonNullable<ReturnType<typeof cycleStatus>>
  windows: Windows
  today: string
}) {
  const pal = usePalette()
  const items: { text: string; color: string }[] = []
  const inRange = (a: string, b: string) => today >= a && today <= b
  if (inRange(windows.fertileStart, windows.fertileEnd)) {
    items.push({
      text:
        windows.ovulation === today
          ? "Ovulation likely today"
          : "Fertile window",
      color: pal.phase.ovulatory[1],
    })
  } else if (today < windows.fertileStart) {
    items.push({
      text: `Fertile ${relativeDays(diffDays(today, windows.fertileStart)).toLowerCase()}`,
      color: pal.phase.ovulatory[1],
    })
  }
  if (inRange(windows.pmsStart, windows.pmsEnd)) {
    items.push({ text: "PMS days, go gently", color: pal.phase.luteal[1] })
  } else if (today < windows.pmsStart && !status.late) {
    items.push({
      text: `PMS ${relativeDays(diffDays(today, windows.pmsStart)).toLowerCase()}`,
      color: pal.phase.luteal[1],
    })
  }
  if (!items.length) return null
  return (
    <div className="flex flex-wrap justify-center gap-2">
      {items.map((i) => (
        <span
          key={i.text}
          className="flex items-center gap-2 rounded-full bg-haze/70 px-3 py-1.5 text-xs text-cream/85"
        >
          <span
            className="size-1.5 rounded-full"
            style={{ background: i.color, boxShadow: `0 0 8px ${i.color}` }}
          />
          {i.text}
        </span>
      ))}
    </div>
  )
}

/** Current phase: a glowing orb, its name, and Mind / Body / Gym notes. */
function PhaseCard({ phase }: { phase: Phase }) {
  const pal = usePalette()
  const [open, setOpen] = useState<"mind" | "body" | "gym">("mind")
  const info = PHASE_INFO[phase]
  const tiles = [
    { id: "mind" as const, label: "Mind", icon: Brain, text: info.mind },
    { id: "body" as const, label: "Body", icon: HeartPulse, text: info.body },
    { id: "gym" as const, label: "Gym", icon: Dumbbell, text: info.gym },
  ]
  const [a] = pal.phase[phase]
  return (
    <div className="flex flex-col items-center text-center">
      <Mono>Current phase</Mono>
      <div className="my-4">
        <PhaseOrb phase={phase} />
      </div>
      <p className="font-display text-5xl font-medium text-cream">
        {PHASE_NAME[phase]}
      </p>
      <p className="mt-3 max-w-xs text-sm leading-relaxed text-cream/65">
        {info.blurb}
      </p>
      <div className="mt-6 grid w-full max-w-sm grid-cols-3 gap-2">
        {tiles.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setOpen(t.id)}
            className={cn(
              "flex flex-col items-center gap-2 rounded-2xl py-4 text-sm transition-all duration-300",
              open === t.id
                ? "bg-haze text-cream"
                : "bg-dusk text-cream/55 hover:text-cream"
            )}
            style={
              open === t.id
                ? { boxShadow: `inset 0 0 0 1px ${a}55, 0 0 24px -8px ${a}` }
                : undefined
            }
          >
            <t.icon className="size-6" strokeWidth={1.25} />
            {t.label}
          </button>
        ))}
      </div>
      <AnimatePresence mode="wait">
        <motion.p
          key={phase + open}
          className="mt-4 min-h-12 max-w-sm text-sm leading-relaxed text-cream/75"
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
        >
          {tiles.find((t) => t.id === open)!.text}
        </motion.p>
      </AnimatePresence>
    </div>
  )
}

function LogSection({
  cycle,
  today,
  selected,
  onBack,
  actions,
}: {
  cycle: CycleSettings
  today: string
  selected: string
  onBack: () => void
  actions: CycleActions
}) {
  const pal = usePalette()
  const log = { ...EMPTY_LOG, ...cycle.logs[selected] }
  const isStart = cycle.starts.includes(selected)
  const isToday = selected === today
  const set = (patch: Parameters<CycleActions["updateDayLog"]>[1]) =>
    actions.updateDayLog(selected, patch)

  return (
    <div className="flex w-full flex-col gap-8">
      <div className="text-center">
        <Mono>{isToday ? "How are you today?" : formatShort(selected)}</Mono>
        {!isToday && (
          <button
            type="button"
            onClick={onBack}
            className="mt-1 text-xs text-cream/50 underline-offset-2 hover:underline"
          >
            back to today
          </button>
        )}
        <div className="mt-5 flex justify-center">
          {isStart ? (
            <button
              type="button"
              onClick={() => actions.removePeriodStart(selected)}
              className="rounded-full bg-haze px-5 py-2.5 text-sm text-cream/80"
            >
              Period started this day · remove
            </button>
          ) : (
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              disabled={selected > today}
              onClick={() => {
                actions.logPeriodStart(selected)
                if (log.flow === "none") set({ flow: "medium" })
              }}
              className="rounded-full bg-cream px-6 py-3 text-sm font-medium text-night disabled:opacity-40"
              style={{
                boxShadow: `0 0 30px -4px ${pal.phase.menstrual[1]}, 0 0 60px -10px ${pal.phase.luteal[1]}`,
              }}
            >
              {isToday
                ? "My period started today"
                : "My period started this day"}
            </motion.button>
          )}
        </div>
      </div>

      <TileRow label="Flow">
        {FLOWS.map((f) => (
          <Tile
            key={f.id}
            label={f.label}
            active={log.flow === f.id}
            glow="#ff2d55"
            onClick={() => set({ flow: f.id })}
          >
            <Droplet fill={f.fill} />
          </Tile>
        ))}
      </TileRow>

      <TileRow label="Feelings">
        {MOODS.map((m) => {
          const [c0, c1] = m.flip
            ? [...pal.phase[m.phase]].reverse()
            : pal.phase[m.phase]
          return (
            <Tile
              key={m.id}
              label={m.id}
              active={log.mood === m.id}
              glow={c0}
              onClick={() => set({ mood: log.mood === m.id ? null : m.id })}
            >
              <span
                className="size-7 rounded-full blur-[1.5px]"
                style={{
                  background: `radial-gradient(circle at 35% 30%, ${c1}, ${c0} 75%)`,
                  boxShadow: `0 0 14px ${c0}88`,
                }}
              />
            </Tile>
          )
        })}
      </TileRow>

      <div>
        <Mono className="mb-3 text-cream/60">Energy</Mono>
        <div className="flex items-center gap-3">
          <span className="text-xs text-cream/40">Drained</span>
          <div className="flex flex-1 gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => {
              const color = [
                pal.phase.luteal[0],
                pal.phase.luteal[1],
                pal.phase.ovulatory[0],
                pal.phase.ovulatory[1],
                pal.phase.follicular[1],
              ][n - 1]
              const on = log.energy !== null && n <= log.energy
              return (
                <button
                  key={n}
                  type="button"
                  aria-label={`Energy ${n} of 5`}
                  aria-pressed={log.energy === n}
                  onClick={() => set({ energy: log.energy === n ? null : n })}
                  className="flex-1 py-3"
                >
                  <span
                    className="block h-1.5 rounded-full transition-all duration-300"
                    style={{
                      background: on
                        ? color
                        : "color-mix(in srgb, var(--k-cream) 12%, transparent)",
                      boxShadow: on ? `0 0 12px ${color}` : undefined,
                    }}
                  />
                </button>
              )
            })}
          </div>
          <span className="text-xs text-cream/40">Electric</span>
        </div>
      </div>

      <div>
        <Mono className="mb-3 text-cream/60">Symptoms</Mono>
        <div className="flex flex-wrap gap-2">
          {SYMPTOMS.map((s) => {
            const on = log.symptoms.includes(s)
            return (
              <motion.button
                key={s}
                type="button"
                whileTap={{ scale: 0.94 }}
                aria-pressed={on}
                onClick={() =>
                  set({
                    symptoms: on
                      ? log.symptoms.filter((x) => x !== s)
                      : [...log.symptoms, s],
                  })
                }
                className={cn(
                  "rounded-full px-4 py-2 text-sm transition-all duration-300",
                  on
                    ? "bg-haze text-cream shadow-[inset_0_0_0_1px_rgba(255,122,162,0.6),0_0_18px_-6px_#ff7aa2]"
                    : "bg-dusk text-cream/55 hover:text-cream"
                )}
              >
                {s}
              </motion.button>
            )
          })}
        </div>
      </div>
    </div>
  )
}

function TileRow({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div>
      <Mono className="mb-3 text-cream/60">{label}</Mono>
      <div className="-mx-5 flex [scrollbar-width:none] gap-3 overflow-x-auto px-5">
        {children}
      </div>
    </div>
  )
}

function Tile({
  label,
  active,
  glow,
  onClick,
  children,
}: {
  label: string
  active: boolean
  glow: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      aria-pressed={active}
      onClick={onClick}
      className="flex w-16 shrink-0 flex-col items-center gap-2"
    >
      <span
        className={cn(
          "grid size-16 place-items-center rounded-full transition-all duration-300",
          active ? "bg-haze" : "bg-dusk"
        )}
        style={
          active
            ? { boxShadow: `inset 0 0 0 1.5px ${glow}, 0 0 22px -4px ${glow}` }
            : undefined
        }
      >
        {children}
      </span>
      <span
        className={cn(
          "text-xs transition-colors",
          active ? "text-cream" : "text-cream/50"
        )}
      >
        {label}
      </span>
    </motion.button>
  )
}

/** A droplet filled to a level, in the period gradient. */
function Droplet({ fill }: { fill: number }) {
  const pal = usePalette()
  const id = useId().replace(/:/g, "")
  const d =
    "M12 2.5C12 2.5 4.5 11.5 4.5 18a7.5 7.5 0 0 0 15 0C19.5 11.5 12 2.5 12 2.5Z"
  return (
    <svg viewBox="0 0 24 28" className="h-8 w-7 overflow-visible">
      <defs>
        <linearGradient id={`${id}g`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={pal.phase.luteal[1]} />
          <stop offset="100%" stopColor={pal.phase.menstrual[0]} />
        </linearGradient>
        <linearGradient id={`${id}t`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#6b3d9a" stopOpacity="0.1" />
          <stop offset="100%" stopColor="#6b3d9a" stopOpacity="0.55" />
        </linearGradient>
        <clipPath id={`${id}c`}>
          <rect x="0" y={2.5 + 23 * (1 - fill)} width="24" height="28" />
        </clipPath>
      </defs>
      <path d={d} fill={`url(#${id}t)`} />
      {fill > 0 && (
        <path
          d={d}
          fill={`url(#${id}g)`}
          clipPath={`url(#${id}c)`}
          style={{ filter: "drop-shadow(0 0 5px rgba(255,79,100,0.6))" }}
        />
      )}
    </svg>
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
    <div className="flex items-center justify-center gap-2 text-sm text-cream/60">
      Last period started
      <TextInput
        type="date"
        aria-label="Period start date"
        className="w-36 border-cream/20 text-center text-sm text-cream"
        max={today}
        value={date}
        onChange={(e) => setDate(e.target.value)}
      />
      <button
        type="button"
        onClick={() => date && onLog(date)}
        className="rounded-full bg-cream px-4 py-1.5 text-sm font-medium text-night"
      >
        Log
      </button>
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
  const pal = usePalette()
  const stats = cycleStats(cycle)
  const patterns = symptomPatterns(cycle, today)
  const moods = moodByPhase(cycle, today)
  const hasMood = moods.some((m) => m.days > 0)

  if (!cycle.starts.length) {
    return (
      <p className="py-16 text-center text-sm text-cream/55">
        Log a period start and a few days of how you feel, and your patterns
        appear here.
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-10">
      <div className="text-center">
        <Mono>Your rhythm</Mono>
        <div className="mt-5 grid grid-cols-3 gap-2">
          <Stat value={stats.avgCycle} label="Avg cycle" />
          <Stat value={stats.avgPeriod} label="Avg period" />
          <Stat
            value={
              stats.shortest !== null
                ? `${stats.shortest}–${stats.longest}`
                : "–"
            }
            label="Range"
          />
        </div>
        <p className="mx-auto mt-5 max-w-sm text-sm leading-relaxed text-cream/70">
          {stats.regularity === "unknown"
            ? "Track two full cycles to learn how regular you are."
            : stats.regularity === "regular"
              ? `Regular. Your cycles vary by ${stats.longest! - stats.shortest!} days or less across ${stats.cyclesTracked} cycles.`
              : `Your cycles vary by ${stats.longest! - stats.shortest!} days, which counts as irregular. Predictions will be rougher; worth mentioning to a doctor if it's new for you.`}
        </p>
      </div>

      <EnergyWave moods={moods} hasMood={hasMood} />

      <div>
        <Mono className="mb-4 text-center">Symptom patterns</Mono>
        {patterns.length ? (
          <ul className="flex flex-col gap-2">
            {patterns.map((p) => {
              const [a, b] = pal.phase[p.phase]
              return (
                <li
                  key={p.symptom}
                  className="flex items-center gap-4 rounded-2xl bg-dusk p-4"
                >
                  <span
                    className="size-9 shrink-0 rounded-full blur-[1px]"
                    style={{
                      background: `radial-gradient(circle at 35% 30%, ${b}, ${a} 70%)`,
                      boxShadow: `0 0 16px ${a}66`,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-cream">{p.symptom}</p>
                    <p className="text-xs text-cream/55">
                      Usually{" "}
                      {p.fromDay === p.toDay
                        ? `day ${p.fromDay}`
                        : `days ${p.fromDay}–${p.toDay}`}{" "}
                      · {PHASE_NAME[p.phase].toLowerCase()} · logged {p.count}×
                    </p>
                  </div>
                  <span className="shrink-0 text-right font-label text-[10px] tracking-wider text-cream/70 uppercase">
                    {p.nextIn === 0
                      ? "Now"
                      : p.nextIn !== null
                        ? relativeDays(p.nextIn)
                        : ""}
                  </span>
                </li>
              )
            })}
          </ul>
        ) : (
          <p className="text-center text-sm text-cream/50">
            Log a symptom on at least two days and its pattern appears here.
          </p>
        )}
      </div>
      <p className="text-center text-[11px] text-cream/35">
        Estimates from your own logs and typical hormone curves, not medical
        advice.
      </p>
    </div>
  )
}

/** Average energy per phase as one glowing wave, top mood under each. */
function EnergyWave({
  moods,
  hasMood,
}: {
  moods: ReturnType<typeof moodByPhase>
  hasMood: boolean
}) {
  const pal = usePalette()
  const uid = useId().replace(/:/g, "")
  const W = 320
  const H = 140
  const peak = moods.reduce(
    (best, m) => ((m.avgEnergy ?? 0) > (best.avgEnergy ?? 0) ? m : best),
    moods[0]
  )
  const pts: [number, number][] = moods.map((m, i) => [
    (i + 0.5) * (W / 4),
    H - 14 - ((m.avgEnergy ?? 0.5) / 5) * (H - 34),
  ])
  const line = smoothPath([[0, pts[0][1]], ...pts, [W, pts[3][1]]])
  return (
    <div className="rounded-[1.75rem] bg-dusk px-4 pt-6 pb-5 text-center">
      <Mono>Energy by phase</Mono>
      {hasMood ? (
        <>
          <p className="mt-3 font-display text-3xl font-medium text-cream">
            Peak: {PHASE_NAME[peak.phase]}
          </p>
          <svg viewBox={`0 0 ${W} ${H}`} className="mt-4 w-full">
            <defs>
              <linearGradient id={`${uid}s`} x1="0" x2="1">
                {PHASES.map((p, i) => (
                  <stop
                    key={p}
                    offset={`${(i / 3) * 100}%`}
                    stopColor={pal.phase[p][0]}
                  />
                ))}
              </linearGradient>
              <linearGradient id={`${uid}f`} x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#fff" stopOpacity="0.5" />
                <stop offset="100%" stopColor="#fff" stopOpacity="0" />
              </linearGradient>
              <mask id={`${uid}m`}>
                <rect width={W} height={H} fill={`url(#${uid}f)`} />
              </mask>
            </defs>
            <path
              d={`${line} L${W},${H} L0,${H}Z`}
              fill={`url(#${uid}s)`}
              mask={`url(#${uid}m)`}
            />
            <motion.path
              d={line}
              fill="none"
              stroke={`url(#${uid}s)`}
              strokeWidth={2.5}
              style={{ filter: "drop-shadow(0 0 6px rgba(255,255,255,0.35))" }}
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              transition={{ duration: 1.4, ease: [0.23, 1, 0.32, 1] }}
            />
          </svg>
          <div className="mt-2 grid grid-cols-4">
            {moods.map((m) => (
              <div key={m.phase}>
                <p className="font-display text-base text-cream italic">
                  {m.topMood ?? "—"}
                </p>
                <p className="mt-1 font-label text-[9px] tracking-wider text-cream/45 uppercase">
                  {PHASE_NAME[m.phase]}
                </p>
              </div>
            ))}
          </div>
        </>
      ) : (
        <p className="mt-3 text-sm text-cream/50">
          Log mood and energy for a few days to compare your phases.
        </p>
      )}
    </div>
  )
}

function Stat({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="rounded-2xl bg-dusk py-4">
      <p className="font-display text-[clamp(1.6rem,8vw,2.25rem)] leading-tight font-medium whitespace-nowrap text-cream tabular-nums">
        {value}
      </p>
      <p className="mt-1 font-label text-[9px] tracking-[0.2em] text-cream/45 uppercase">
        {label}
      </p>
    </div>
  )
}

/** A month of moons: each day tinted by its phase, period days in red. */
function CalendarView({
  cycle,
  today,
}: {
  cycle: CycleSettings
  today: string
}) {
  const pal = usePalette()
  const [month, setMonth] = useState(() => today.slice(0, 7))
  const first = `${month}-01`
  const firstDate = fromISODate(first)
  const daysInMonth = new Date(
    firstDate.getFullYear(),
    firstDate.getMonth() + 1,
    0
  ).getDate()
  const lead = weekdayIndex(first)
  const { logged, predicted } = periodDays(
    cycle,
    addDays(first, daysInMonth + 1)
  )
  const shift = (n: number) => {
    const d = new Date(firstDate.getFullYear(), firstDate.getMonth() + n, 1)
    setMonth(toISODate(d).slice(0, 7))
  }
  const history = cycleHistory(cycle).reverse()

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="mb-5 flex items-center justify-between">
          <button
            type="button"
            aria-label="Previous month"
            onClick={() => shift(-1)}
            className="grid size-9 place-items-center rounded-full text-cream/60 hover:bg-haze hover:text-cream"
          >
            <ChevronLeft className="size-4" />
          </button>
          <AnimatePresence mode="wait">
            <motion.p
              key={month}
              className="font-display text-4xl font-medium text-cream"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
            >
              {firstDate.toLocaleDateString(undefined, { month: "long" })}
              <span className="ml-2 text-xl text-cream/40">
                {firstDate.getFullYear()}
              </span>
            </motion.p>
          </AnimatePresence>
          <button
            type="button"
            aria-label="Next month"
            onClick={() => shift(1)}
            className="grid size-9 place-items-center rounded-full text-cream/60 hover:bg-haze hover:text-cream"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-y-1 border-t border-cream/10 pt-3">
          {["M", "T", "W", "T", "F", "S", "S"].map((w, i) => (
            <span
              key={i}
              className="pb-1 text-center font-label text-[10px] tracking-wider text-cream/40"
            >
              {w}
            </span>
          ))}
          {Array.from({ length: lead }, (_, i) => (
            <span key={`l${i}`} />
          ))}
          {Array.from({ length: daysInMonth }, (_, i) => {
            const d = addDays(first, i)
            const info = dayInfo(cycle, d)
            const color = info
              ? dayColor(info.day, info.length, cycle.periodLength, pal.phase)
              : "#6b6880"
            const isLogged = logged.has(d)
            const isPred = predicted.has(d)
            const prevIn = logged.has(addDays(d, -1)) && weekdayIndex(d) !== 0
            const nextIn = logged.has(addDays(d, 1)) && weekdayIndex(d) !== 6
            return (
              <div
                key={d}
                className="flex flex-col items-center gap-1.5 py-1.5"
              >
                <svg viewBox="-10 -10 20 20" className="size-4">
                  <MoonGlyph
                    r={7.5}
                    phase={info ? moonPhaseFor(info.day, info.length) : 0}
                    color={color}
                    dim={!info}
                  />
                </svg>
                <span className="relative grid h-7 w-full place-items-center">
                  {isLogged && (
                    <span
                      className={cn(
                        "absolute inset-y-0 bg-[#ff2d55] shadow-[0_0_14px_rgba(255,45,85,0.55)]",
                        prevIn ? "left-0" : "left-1 rounded-l-full",
                        nextIn ? "right-0" : "right-1 rounded-r-full"
                      )}
                    />
                  )}
                  {isPred && !isLogged && (
                    <span className="absolute inset-y-0 right-1 left-1 rounded-full ring-1 ring-[#ff2d55]/70" />
                  )}
                  <span
                    className={cn(
                      "relative grid size-7 place-items-center rounded-full text-sm tabular-nums",
                      isLogged ? "font-medium text-white" : "text-cream/75",
                      d === today && !isLogged && "ring-1 ring-cream",
                      d === today && "font-bold"
                    )}
                  >
                    {i + 1}
                  </span>
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {history.length > 0 && (
        <div>
          <Mono className="mb-4 text-center">Past cycles</Mono>
          <ul className="flex flex-col gap-2">
            {history.map((c) => {
              const len = c.length ?? diffDays(c.start, today) + 1
              return (
                <li key={c.start} className="rounded-2xl bg-dusk px-4 py-3">
                  <div className="mb-2 flex justify-between text-sm">
                    <span className="text-cream">
                      {formatShort(c.start)}
                      {c.length === null && (
                        <span className="text-cream/45"> · now</span>
                      )}
                    </span>
                    <span className="font-label text-[11px] text-cream/55 tabular-nums">
                      {c.length ? `${c.length} days` : `day ${len}`} · period{" "}
                      {c.periodLength}d
                    </span>
                  </div>
                  <div className="flex h-1.5 overflow-hidden rounded-full">
                    {Array.from({ length: len }, (_, i) => (
                      <span
                        key={i}
                        className="flex-1"
                        style={{
                          background: dayColor(
                            i + 1,
                            c.length ?? Math.max(len, 21),
                            c.periodLength,
                            pal.phase
                          ),
                        }}
                      />
                    ))}
                  </div>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
