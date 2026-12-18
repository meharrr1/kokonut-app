import { addDays, weekdayIndex } from "@/lib/dates"
import type { GymDay } from "@/lib/types"

/** Monday of the week that holds `date`. */
export function weekStart(date: string): string {
  return addDays(date, -weekdayIndex(date))
}

export function weekDates(date: string): string[] {
  const start = weekStart(date)
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}

/**
 * Which slot of the split falls on each day of `date`'s week (Mon = 0).
 *
 * The split is a weekly plan, but it follows what was actually done: logging
 * another day's workout swaps the two days for the rest of the week. Training
 * Friday's session on Thursday therefore moves Thursday's rest to Friday.
 */
export function weekPlan(
  gymLog: Record<string, number>,
  date: string,
  skip?: string
): number[] {
  const plan = [0, 1, 2, 3, 4, 5, 6]
  weekDates(date).forEach((d, w) => {
    const slot = d === skip ? undefined : gymLog[d]
    if (slot === undefined || plan[w] === slot) return
    const j = plan.indexOf(slot, w + 1)
    if (j !== -1) [plan[w], plan[j]] = [plan[j], plan[w]]
    else plan[w] = slot
  })
  return plan
}

/** The slot to log when `focus` was done on `date`: the nearest one still ahead. */
export function slotForFocus(
  gym: GymDay[],
  gymLog: Record<string, number>,
  date: string,
  focus: string
): number {
  const plan = weekPlan(gymLog, date, date)
  const w = weekdayIndex(date)
  const ahead = [...plan.slice(w), ...plan.slice(0, w)]
  return ahead.find((s) => gym[s].focus === focus) ?? 0
}

export function didTrain(
  gym: GymDay[],
  gymLog: Record<string, number>,
  date: string
): boolean {
  const slot = gymLog[date]
  return slot !== undefined && !gym[slot]?.rest
}
