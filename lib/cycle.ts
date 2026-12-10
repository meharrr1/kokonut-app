import { addDays, diffDays } from "@/lib/dates"
import type { CycleSettings } from "@/lib/types"

export type Phase = "menstrual" | "follicular" | "ovulatory" | "luteal"

export interface CycleStatus {
  day: number
  phase: Phase
  cycleLength: number
  lastStart: string
  nextStart: string
  daysUntilNext: number
  late: boolean
}

export const PHASE_INFO: Record<
  Phase,
  { label: string; blurb: string; gym: string }
> = {
  menstrual: {
    label: "Menstrual",
    blurb: "Period days. Hormones are at their lowest.",
    gym: "Energy can dip. Keep the session but listen to your body: lighter loads, longer warm-up, and it's fine to cut a set.",
  },
  follicular: {
    label: "Follicular",
    blurb: "Estrogen is rising, so energy and mood usually climb.",
    gym: "Often your strongest stretch. A good time to push heavier weights or try a new PR.",
  },
  ovulatory: {
    label: "Ovulatory",
    blurb: "Around ovulation. Energy usually peaks.",
    gym: "Power and strength tend to peak. Warm up well, since joints can be a bit looser.",
  },
  luteal: {
    label: "Luteal",
    blurb: "Progesterone rises. You may feel warmer, hungrier or more tired.",
    gym: "Steady, moderate sessions feel best. Keep hydrated and focus on form over PRs, especially late in this phase.",
  },
}

/** Average of the gaps between recent starts, or the setting if too few. */
export function averageCycleLength(settings: CycleSettings): number {
  const sorted = [...settings.starts].sort()
  const gaps: number[] = []
  for (let i = 1; i < sorted.length; i++) {
    const g = diffDays(sorted[i - 1], sorted[i])
    if (g >= 15 && g <= 60) gaps.push(g)
  }
  const recent = gaps.slice(-6)
  if (recent.length === 0) return settings.cycleLength
  return Math.round(recent.reduce((a, b) => a + b, 0) / recent.length)
}

export function phaseForDay(
  day: number,
  cycleLength: number,
  periodLength: number
): Phase {
  const ovulation = cycleLength - 14
  if (day <= periodLength) return "menstrual"
  if (day < ovulation - 1) return "follicular"
  if (day <= ovulation + 1) return "ovulatory"
  return "luteal"
}

export function cycleStatus(
  settings: CycleSettings,
  today: string
): CycleStatus | null {
  const past = settings.starts.filter((s) => s <= today).sort()
  const lastStart = past.at(-1)
  if (!lastStart) return null
  const cycleLength = averageCycleLength(settings)
  const day = diffDays(lastStart, today) + 1
  const nextStart = addDays(lastStart, cycleLength)
  return {
    day,
    phase: phaseForDay(day, cycleLength, settings.periodLength),
    cycleLength,
    lastStart,
    nextStart,
    daysUntilNext: diffDays(today, nextStart),
    late: day > cycleLength,
  }
}

/** Logged and predicted period days, for the calendar. */
export function periodDays(
  settings: CycleSettings,
  until: string
): { logged: Set<string>; predicted: Set<string> } {
  const logged = new Set<string>()
  const predicted = new Set<string>()
  const sorted = [...settings.starts].sort()
  for (const s of sorted) {
    for (let i = 0; i < settings.periodLength; i++) logged.add(addDays(s, i))
  }
  const last = sorted.at(-1)
  if (last) {
    const cycleLength = averageCycleLength(settings)
    let next = addDays(last, cycleLength)
    while (next <= until) {
      for (let i = 0; i < settings.periodLength; i++) {
        const d = addDays(next, i)
        if (!logged.has(d)) predicted.add(d)
      }
      next = addDays(next, cycleLength)
    }
  }
  return { logged, predicted }
}
