export type TaskKind = "work" | "chore"
export type Repeat = "none" | "daily" | "weekly"

export interface Task {
  id: string
  title: string
  kind: TaskKind
  repeat: Repeat
  /** Date it was last ticked off; repeating tasks reset after that day. */
  doneOn: string | null
}

export interface Deadline {
  id: string
  title: string
  due: string
  kind: "work" | "personal"
  done: boolean
}

export type Flow = "none" | "light" | "medium" | "heavy"

export interface DayLog {
  flow: Flow
  mood: string | null
  energy: number | null // 1-5
  symptoms: string[]
}

export interface CycleSettings {
  /** Period start dates, any order. */
  starts: string[]
  cycleLength: number
  periodLength: number
  logs: Record<string, DayLog>
}

export interface GymDay {
  focus: string
  rest: boolean
}

export interface AppData {
  version: 2
  tasks: Task[]
  deadlines: Deadline[]
  cycle: CycleSettings
  /** Index 0 = Monday. */
  gym: GymDay[]
  /** Date → index into `gym` of what was actually done that day. */
  gymLog: Record<string, number>
}
