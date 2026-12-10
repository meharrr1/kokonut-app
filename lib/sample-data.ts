import type { AppData } from "@/lib/types"

export const DEFAULT_GYM_SPLIT = [
  { focus: "Legs", rest: false },
  { focus: "Back & Biceps", rest: false },
  { focus: "Shoulders & Triceps", rest: false },
  { focus: "Rest day", rest: true },
  { focus: "Glutes & Abs", rest: false },
  { focus: "Back & Biceps", rest: false },
  { focus: "Shoulders & Triceps", rest: false },
]

/** What a brand-new user starts with: only the gym split. */
export function emptyData(): AppData {
  return {
    version: 2,
    tasks: [],
    deadlines: [],
    cycle: { starts: [], cycleLength: 28, periodLength: 5, logs: {} },
    gym: DEFAULT_GYM_SPLIT,
    workouts: [],
  }
}
