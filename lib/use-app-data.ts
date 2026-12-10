"use client"

import { useCallback, useEffect, useState } from "react"

import { diffDays } from "@/lib/dates"
import { emptyData } from "@/lib/sample-data"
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

const STORAGE_KEY = "daily-app"

/** Data lives in this browser's localStorage: private, no account. */
function load(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      const saved = JSON.parse(raw) as Partial<AppData>
      const base = emptyData()
      return {
        ...base,
        ...saved,
        version: 2,
        tasks: Array.isArray(saved.tasks) ? saved.tasks : [],
        deadlines: Array.isArray(saved.deadlines) ? saved.deadlines : [],
        workouts: Array.isArray(saved.workouts) ? saved.workouts : [],
        cycle: { ...base.cycle, ...saved.cycle },
        // The app needs exactly one entry per weekday.
        gym:
          Array.isArray(saved.gym) && saved.gym.length === 7
            ? saved.gym
            : base.gym,
      }
    }
  } catch {
    // Unreadable data: start fresh rather than crash.
  }
  return emptyData()
}

export function useAppData(today: string) {
  const [data, setData] = useState<AppData>(load)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
  }, [data])

  const toggleWorkout = useCallback(
    (date: string) =>
      setData((d) => ({
        ...d,
        workouts: d.workouts.includes(date)
          ? d.workouts.filter((w) => w !== date)
          : [...d.workouts, date],
      })),
    []
  )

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

  const removePeriodStart = useCallback(
    (date: string) =>
      setData((d) => ({
        ...d,
        cycle: { ...d.cycle, starts: d.cycle.starts.filter((s) => s !== date) },
      })),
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

  const updateGymDay = useCallback(
    (index: number, patch: Partial<AppData["gym"][number]>) =>
      setData((d) => ({
        ...d,
        gym: d.gym.map((g, i) => (i === index ? { ...g, ...patch } : g)),
      })),
    []
  )

  return {
    data,
    toggleWorkout,
    updateGymDay,
    toggleTask,
    addTask,
    removeTask,
    toggleDeadline,
    addDeadline,
    removeDeadline,
    logPeriodStart,
    removePeriodStart,
    updateDayLog,
  }
}

export type AppActions = ReturnType<typeof useAppData>
