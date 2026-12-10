import { addDays } from "@/lib/dates"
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

/** Example content so the first open isn't empty. */
export function sampleData(today: string): AppData {
  return {
    version: 1,
    tasks: [
      { id: "t1", title: "Reply to team emails", kind: "work", repeat: "daily", doneOn: today },
      { id: "t2", title: "Finish weekly report draft", kind: "work", repeat: "none", doneOn: null },
      { id: "t3", title: "Prep slides for Thursday sync", kind: "work", repeat: "none", doneOn: null },
      { id: "t4", title: "Do the dishes", kind: "chore", repeat: "daily", doneOn: today },
      { id: "t5", title: "Laundry", kind: "chore", repeat: "weekly", doneOn: null },
      { id: "t6", title: "Grocery run", kind: "chore", repeat: "none", doneOn: null },
    ],
    deadlines: [
      { id: "d0", title: "Expense claims", due: addDays(today, -1), kind: "work", done: false },
      { id: "d1", title: "Q4 report due", due: today, kind: "work", done: false },
      { id: "d2", title: "Pay credit card bill", due: addDays(today, 2), kind: "personal", done: false },
      { id: "d3", title: "Client proposal", due: addDays(today, 5), kind: "work", done: false },
      { id: "d4", title: "Renew gym membership", due: addDays(today, 12), kind: "personal", done: false },
    ],
    cycle: {
      starts: [addDays(today, -71), addDays(today, -43), addDays(today, -15)],
      cycleLength: 28,
      periodLength: 5,
      logs: {},
    },
    gym: DEFAULT_GYM_SPLIT,
  }
}
