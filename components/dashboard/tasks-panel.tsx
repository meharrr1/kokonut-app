"use client"

import { Plus, Repeat, Trash2 } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"

import { RollingText, listItem } from "@/components/dashboard/motion"
import { Badge, Checkbox, Chip, TextInput } from "@/components/dashboard/ui"
import { Button } from "@/components/ui/button"
import type { Repeat as RepeatT, Task, TaskKind } from "@/lib/types"
import { isTaskDone, type AppActions } from "@/lib/use-app-data"
import { cn } from "@/lib/utils"

type Filter = "all" | TaskKind

export function TasksPanel({
  tasks,
  today,
  actions,
}: {
  tasks: Task[]
  today: string
  actions: Pick<AppActions, "toggleTask" | "addTask" | "removeTask">
}) {
  const [filter, setFilter] = useState<Filter>("all")
  const [title, setTitle] = useState("")
  const [kind, setKind] = useState<TaskKind>("work")
  const [repeat, setRepeat] = useState<RepeatT>("none")

  const shown = tasks
    .filter((t) => filter === "all" || t.kind === filter)
    .map((t) => ({ task: t, done: isTaskDone(t, today) }))
    .sort((a, b) => Number(a.done) - Number(b.done))
  const left = shown.filter((s) => !s.done).length

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex gap-1.5">
          <Chip active={filter === "all"} onClick={() => setFilter("all")}>
            All
          </Chip>
          <Chip
            tone="sky"
            active={filter === "work"}
            onClick={() => setFilter("work")}
          >
            Work
          </Chip>
          <Chip
            tone="violet"
            active={filter === "chore"}
            onClick={() => setFilter("chore")}
          >
            Chores
          </Chip>
        </div>
        <span className="flex items-center gap-1 text-xs text-zinc-500 tabular-nums">
          <RollingText value={left} /> left
        </span>
      </div>

      <ul className="flex flex-col">
        <AnimatePresence initial={false} mode="popLayout">
          {shown.map(({ task, done }) => (
            <motion.li
              key={task.id}
              {...listItem}
              className="group flex items-center gap-3 border-b border-white/[0.05] py-2.5 last:border-0"
            >
              <Checkbox
                checked={done}
                onChange={() => actions.toggleTask(task.id)}
                label={`Mark "${task.title}" ${done ? "not done" : "done"}`}
                tone={task.kind === "work" ? "bg-sky-400" : "bg-violet-400"}
              />
              <span
                className={cn(
                  "size-1.5 shrink-0 rounded-full",
                  task.kind === "work" ? "bg-sky-400" : "bg-violet-400"
                )}
                aria-hidden="true"
              />
              <span
                className={cn(
                  "min-w-0 flex-1 truncate text-sm",
                  done ? "text-zinc-500 line-through" : "text-zinc-100"
                )}
              >
                {task.title}
              </span>
              {task.repeat !== "none" && (
                <Badge className="flex items-center gap-1">
                  <Repeat className="size-3" aria-hidden="true" />
                  {task.repeat}
                </Badge>
              )}
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Delete "${task.title}"`}
                className="text-zinc-500 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-sm:opacity-60"
                onClick={() => actions.removeTask(task.id)}
              >
                <Trash2 />
              </Button>
            </motion.li>
          ))}
          {shown.length === 0 && (
            <motion.li
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="py-6 text-center text-sm text-zinc-500"
            >
              Nothing here yet. Add one below.
            </motion.li>
          )}
        </AnimatePresence>
      </ul>

      <form
        className="flex flex-col gap-2 rounded-xl bg-zinc-950/60 p-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim()) return
          actions.addTask({ title: title.trim(), kind, repeat })
          setTitle("")
        }}
      >
        <div className="flex gap-2">
          <TextInput
            className="flex-1"
            placeholder="Add a task…"
            aria-label="New task"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Button type="submit" size="icon-lg" aria-label="Add task">
            <Plus />
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Chip
            tone="sky"
            active={kind === "work"}
            onClick={() => setKind("work")}
          >
            Work
          </Chip>
          <Chip
            tone="violet"
            active={kind === "chore"}
            onClick={() => setKind("chore")}
          >
            Chore
          </Chip>
          <span className="mx-1 w-px bg-zinc-800" aria-hidden="true" />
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
