/**
 * Cycle insights computed from what the user logged. Pure functions, no UI.
 * All dates are local "YYYY-MM-DD" strings.
 */
import {
  averageCycleLength,
  cycleStatus,
  phaseForDay,
  type CycleStatus,
  type Phase,
} from "@/lib/cycle"
import { addDays, diffDays } from "@/lib/dates"
import type { CycleSettings } from "@/lib/types"

export interface CycleRecord {
  start: string
  /** Days until the next start; null for the cycle in progress. */
  length: number | null
  periodLength: number
}

/** Logged flow days counted from a start, else the default period length. */
function periodLengthFrom(settings: CycleSettings, start: string) {
  let n = 0
  while (
    n < 12 &&
    (settings.logs[addDays(start, n)]?.flow ?? "none") !== "none"
  )
    n++
  return n > 0 ? n : settings.periodLength
}

export function cycleHistory(settings: CycleSettings): CycleRecord[] {
  const starts = [...new Set(settings.starts)].sort()
  return starts.map((start, i) => ({
    start,
    length: i + 1 < starts.length ? diffDays(start, starts[i + 1]) : null,
    periodLength: periodLengthFrom(settings, start),
  }))
}

export interface CycleStats {
  cyclesTracked: number
  avgCycle: number
  shortest: number | null
  longest: number | null
  avgPeriod: number
  regularity: "regular" | "irregular" | "unknown"
}

export function cycleStats(settings: CycleSettings): CycleStats {
  const history = cycleHistory(settings)
  const lengths = history
    .map((c) => c.length)
    .filter((l): l is number => l !== null && l >= 15 && l <= 60)
  const periods = history.map((c) => c.periodLength)
  const spread = lengths.length
    ? Math.max(...lengths) - Math.min(...lengths)
    : 0
  return {
    cyclesTracked: lengths.length,
    avgCycle: averageCycleLength(settings),
    shortest: lengths.length ? Math.min(...lengths) : null,
    longest: lengths.length ? Math.max(...lengths) : null,
    avgPeriod: periods.length
      ? Math.round(periods.reduce((a, b) => a + b, 0) / periods.length)
      : settings.periodLength,
    // A spread of 7 days or less between cycles is generally considered regular.
    regularity:
      lengths.length < 2 ? "unknown" : spread <= 7 ? "regular" : "irregular",
  }
}

export interface Windows {
  ovulation: string
  fertileStart: string
  fertileEnd: string
  pmsStart: string
  pmsEnd: string
}

/** Estimated windows for the cycle in progress (calendar method). */
export function cycleWindows(status: CycleStatus): Windows {
  // Same convention as phaseForDay: ovulation on day (cycle length - 14),
  // e.g. day 14 of a 28-day cycle, which is 15 days before the next start.
  const ovulation = addDays(status.nextStart, -15)
  return {
    ovulation,
    fertileStart: addDays(ovulation, -5),
    fertileEnd: addDays(ovulation, 1),
    pmsStart: addDays(status.nextStart, -5),
    pmsEnd: addDays(status.nextStart, -1),
  }
}

/** Cycle day and phase for any date, past or predicted. */
export function dayInfo(
  settings: CycleSettings,
  date: string
): { day: number; phase: Phase; length: number } | null {
  const starts = [...settings.starts].sort()
  const length = averageCycleLength(settings)
  const before = starts.filter((s) => s <= date)
  let start = before.at(-1)
  if (!start) return null
  // Past cycles use their real length; the open one repeats the average.
  const next = starts.find((s) => s > date)
  const cycleLen = next ? diffDays(start, next) : length
  let day = diffDays(start, date) + 1
  if (!next && day > length) {
    const k = Math.floor((day - 1) / length)
    start = addDays(start, k * length)
    day = diffDays(start, date) + 1
  }
  return {
    day,
    phase: phaseForDay(day, cycleLen, settings.periodLength),
    length: cycleLen,
  }
}

export interface SymptomPattern {
  symptom: string
  count: number
  fromDay: number
  toDay: number
  phase: Phase
  /** Days until the typical window next starts (0 = in it now). */
  nextIn: number | null
}

function percentile(sorted: number[], p: number) {
  return sorted[
    Math.min(sorted.length - 1, Math.floor(p * (sorted.length - 1) + 0.5))
  ]
}

function mode<T>(items: T[]): T | undefined {
  const counts = new Map<T, number>()
  for (const x of items) counts.set(x, (counts.get(x) ?? 0) + 1)
  return [...counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0]
}

/** Symptoms logged at least twice, with the cycle days they tend to land on. */
export function symptomPatterns(
  settings: CycleSettings,
  today: string
): SymptomPattern[] {
  const byName = new Map<string, { day: number; phase: Phase }[]>()
  for (const [date, log] of Object.entries(settings.logs)) {
    if (date > today) continue
    const info = dayInfo(settings, date)
    if (!info) continue
    for (const s of log.symptoms)
      byName.set(s, [...(byName.get(s) ?? []), info])
  }
  const status = cycleStatus(settings, today)
  return [...byName.entries()]
    .filter(([, hits]) => hits.length >= 2)
    .map(([symptom, hits]) => {
      const days = hits.map((h) => h.day).sort((a, b) => a - b)
      const fromDay = percentile(days, 0.25)
      const toDay = percentile(days, 0.75)
      let nextIn: number | null = null
      if (status) {
        if (status.day >= fromDay && status.day <= toDay) nextIn = 0
        else if (status.day < fromDay) nextIn = fromDay - status.day
        else nextIn = status.cycleLength - status.day + fromDay
      }
      return {
        symptom,
        count: hits.length,
        fromDay,
        toDay,
        phase: mode(hits.map((h) => h.phase))!,
        nextIn,
      }
    })
    .sort((a, b) => b.count - a.count)
}

export interface PhaseMood {
  phase: Phase
  topMood: string | null
  avgEnergy: number | null
  days: number
}

export function moodByPhase(
  settings: CycleSettings,
  today: string
): PhaseMood[] {
  const phases: Phase[] = ["menstrual", "follicular", "ovulatory", "luteal"]
  const buckets = new Map<
    Phase,
    { moods: string[]; energy: number[]; days: number }
  >(phases.map((p) => [p, { moods: [], energy: [], days: 0 }]))
  for (const [date, log] of Object.entries(settings.logs)) {
    if (date > today) continue
    const info = dayInfo(settings, date)
    if (!info) continue
    const b = buckets.get(info.phase)!
    if (log.mood || log.energy !== null) b.days++
    if (log.mood) b.moods.push(log.mood)
    if (log.energy !== null) b.energy.push(log.energy)
  }
  return phases.map((phase) => {
    const b = buckets.get(phase)!
    return {
      phase,
      days: b.days,
      topMood: mode(b.moods) ?? null,
      avgEnergy: b.energy.length
        ? Math.round(
            (b.energy.reduce((a, c) => a + c, 0) / b.energy.length) * 10
          ) / 10
        : null,
    }
  })
}
