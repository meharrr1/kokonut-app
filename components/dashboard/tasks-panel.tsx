"use client"

import { Check, ChevronRight, RotateCcw, X } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"

import { Caption, GlowScene } from "@/components/dashboard/glow-scene"
import { Chip, GlowButton, TextInput } from "@/components/dashboard/ui"
import type { Repeat, Task, TaskKind } from "@/lib/types"
import { isTaskDone, type AppActions } from "@/lib/use-app-data"

const KIND = {
  work: { color: "#22d3ee", glow: "rgba(34,211,238,0.28)", label: "Work" },
  chore: { color: "#c084fc", glow: "rgba(192,132,252,0.28)", label: "Chore" },
} as const

/** One task at a time, in big type: finish it and the next one fades in. */
export function TasksPanel({
  tasks,
  today,
  actions,
}: {
  tasks: Task[]
  today: string
  actions: Pick<AppActions, "toggleTask" | "addTask" | "removeTask">
}) {
  const [title, setTitle] = useState("")
  const [kind, setKind] = useState<TaskKind>("work")
  const [repeat, setRepeat] = useState<Repeat>("none")
  const [skip, setSkip] = useState(0)
  const open = tasks.filter((t) => !isTaskDone(t, today))
  const done = tasks.filter((t) => isTaskDone(t, today))
  const focus = open.length ? open[skip % open.length] : null
  const upNext = open.filter((t) => t !== focus).slice(0, 3)

  return (
    <div className="flex flex-col gap-6">
      {focus ? (
        <GlowScene
          sceneKey={focus.id}
          glow={KIND[focus.kind].glow}
          label={`${KIND[focus.kind].label}${focus.repeat !== "none" ? ` · ${focus.repeat}` : ""}`}
          title={focus.title}
          sub={`${open.length} to go · ${done.length} done today`}
        />
      ) : (
        <GlowScene
          sceneKey="clear"
          glow="rgba(148,163,184,0.2)"
          label="Today"
          title={tasks.length ? "All clear" : "Nothing yet"}
          sub={
            tasks.length
              ? "Everything's done. Breathe. ✨"
              : "Add your first task below."
          }
        />
      )}

      {focus && (
        <div className="flex items-center justify-center gap-6">
          <button
            type="button"
            aria-label={`Delete "${focus.title}"`}
            onClick={() => actions.removeTask(focus.id)}
            className="rounded-full p-2 text-zinc-600 transition-colors hover:text-zinc-300"
          >
            <X className="size-4" />
          </button>
          <GlowButton
            color={KIND[focus.kind].color}
            aria-label={`Done: ${focus.title}`}
            onClick={() => actions.toggleTask(focus.id)}
          >
            <Check className="size-6" />
          </GlowButton>
          <button
            type="button"
            aria-label="Show another task"
            disabled={open.length < 2}
            onClick={() => setSkip((s) => s + 1)}
            className="rounded-full p-2 text-zinc-600 transition-colors hover:text-zinc-300 disabled:opacity-30"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      )}

      {upNext.length > 0 && (
        <div className="text-center">
          <Caption>Up next</Caption>
          <ul className="flex flex-col gap-1.5">
            {upNext.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  onClick={() => setSkip(open.indexOf(t))}
                  className="text-sm text-zinc-500 transition-colors hover:text-zinc-200"
                >
                  <span
                    className="mr-2 inline-block size-1.5 rounded-full align-middle"
                    style={{ background: KIND[t.kind].color }}
                  />
                  {t.title}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {done.length > 0 && (
        <div className="text-center">
          <Caption>Done today</Caption>
          <ul className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            <AnimatePresence>
              {done.map((t) => (
                <motion.li
                  key={t.id}
                  layout
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                >
                  <button
                    type="button"
                    onClick={() => actions.toggleTask(t.id)}
                    aria-label={`Undo "${t.title}"`}
                    className="group flex items-center gap-1 text-xs text-zinc-600 line-through hover:text-zinc-300"
                  >
                    {t.title}
                    <RotateCcw className="size-3 opacity-0 group-hover:opacity-100" />
                  </button>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      )}

      <form
        className="mx-auto flex w-full max-w-sm flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim()) return
          actions.addTask({ title: title.trim(), kind, repeat })
          setTitle("")
        }}
      >
        <TextInput
          placeholder="Add a task, press enter"
          aria-label="New task"
          className="text-center"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="flex flex-wrap justify-center gap-1">
          {(["work", "chore"] as const).map((k) => (
            <Chip key={k} active={kind === k} onClick={() => setKind(k)}>
              {KIND[k].label}
            </Chip>
          ))}
          <span className="mx-1 w-px bg-white/10" aria-hidden="true" />
          {(["none", "daily", "weekly"] as const).map((r) => (
            <Chip key={r} active={repeat === r} onClick={() => setRepeat(r)}>
              {r === "none" ? "Once" : r === "daily" ? "Daily" : "Weekly"}
            </Chip>
          ))}
        </div>
      </form>
    </div>
  )
}
