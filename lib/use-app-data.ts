"use client"

import { useCallback, useState } from "react"

import { diffDays } from "@/lib/dates"
import { sampleData } from "@/lib/sample-data"
import type { AppData, Deadline, DayLog, Task } from "@/lib/types"

export function isTaskDone(task: Task, today: string): boolean {
  if (!task.doneOn) return false
  if (task.repeat === "daily") return task.doneOn === today
  if (task.repeat === "weekly") return diffDays(task.doneOn, today) < 7
  return true
}

const newId = () => Math.random().toString(36).slice(2, 10)

export const EMPTY_LOG: DayLog = {
  flow: "none",
  mood: null,
  energy: null,
  symptoms: [],
}

// TODO (after checkpoint 2): persist to localStorage.
export function useAppData(today: string) {
  const [data, setData] = useState<AppData>(() => sampleData(today))

  const toggleTask = useCallback(
    (id: string) =>
      setData((d) => ({
        ...d,
        tasks: d.tasks.map((t) =>
          t.id === id
            ? { ...t, doneOn: isTaskDone(t, today) ? null : today }
            : t
        ),
      })),
    [today]
  )

  const addTask = useCallback(
    (task: Omit<Task, "id" | "doneOn">) =>
      setData((d) => ({
        ...d,
        tasks: [...d.tasks, { ...task, id: newId(), doneOn: null }],
      })),
    []
  )

  const removeTask = useCallback(
    (id: string) =>
      setData((d) => ({ ...d, tasks: d.tasks.filter((t) => t.id !== id) })),
    []
  )

  const toggleDeadline = useCallback(
    (id: string) =>
      setData((d) => ({
        ...d,
        deadlines: d.deadlines.map((x) =>
          x.id === id ? { ...x, done: !x.done } : x
        ),
      })),
    []
  )

  const addDeadline = useCallback(
    (deadline: Omit<Deadline, "id" | "done">) =>
      setData((d) => ({
        ...d,
        deadlines: [...d.deadlines, { ...deadline, id: newId(), done: false }],
      })),
    []
  )

  const removeDeadline = useCallback(
    (id: string) =>
      setData((d) => ({
        ...d,
        deadlines: d.deadlines.filter((x) => x.id !== id),
      })),
    []
  )

  const logPeriodStart = useCallback(
    (date: string) =>
      setData((d) =>
        d.cycle.starts.includes(date)
          ? d
          : { ...d, cycle: { ...d.cycle, starts: [...d.cycle.starts, date] } }
      ),
    []
  )

  const updateDayLog = useCallback(
    (date: string, patch: Partial<DayLog>) =>
      setData((d) => ({
        ...d,
        cycle: {
          ...d.cycle,
          logs: {
            ...d.cycle.logs,
            [date]: { ...EMPTY_LOG, ...d.cycle.logs[date], ...patch },
          },
        },
      })),
    []
  )

  return {
    data,
    toggleTask,
    addTask,
    removeTask,
    toggleDeadline,
    addDeadline,
    removeDeadline,
    logPeriodStart,
    updateDayLog,
  }
}

export type AppActions = ReturnType<typeof useAppData>
