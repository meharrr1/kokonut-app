"use client"

import { RotateCcw, X } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"

import { Chip, TextInput } from "@/components/dashboard/ui"
import { Button } from "@/components/ui/button"
import type { Repeat, Task, TaskKind } from "@/lib/types"
import { isTaskDone, type AppActions } from "@/lib/use-app-data"
import { cn } from "@/lib/utils"

const KIND = {
  work: { color: "#22d3ee", label: "Work" },
  chore: { color: "#c084fc", label: "Chore" },
} as const

/** Stable pseudo-random number per task, so bubbles don't jump on re-render. */
function seed(id: string, salt = 0) {
  let h = salt
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) | 0
  return (Math.abs(h) % 1000) / 1000
}

function bubbleSize(title: string) {
  return Math.round(Math.min(132, Math.max(84, 64 + title.length * 2.6)))
}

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
  const open = tasks.filter((t) => !isTaskDone(t, today))
  const popped = tasks.filter((t) => isTaskDone(t, today))

  return (
    <div className="flex flex-col gap-5">
      <div className="relative flex min-h-64 flex-wrap content-center items-center justify-center gap-3 py-4">
        <AnimatePresence>
          {open.map((t) => (
            <Bubble
              key={t.id}
              task={t}
              onPop={() => actions.toggleTask(t.id)}
            />
          ))}
        </AnimatePresence>
        {open.length === 0 && (
          <motion.p
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="text-center text-sm text-zinc-500"
          >
            {tasks.length === 0
              ? "No bubbles yet. Blow one below ↓"
              : "All popped. Nice. ✨"}
          </motion.p>
        )}
      </div>

      {popped.length > 0 && (
        <div>
          <p className="mb-2 text-[11px] tracking-widest text-zinc-600 uppercase">
            Popped today
          </p>
          <ul className="flex flex-wrap gap-1.5">
            <AnimatePresence>
              {popped.map((t) => (
                <motion.li
                  key={t.id}
                  layout
                  initial={{ opacity: 0, scale: 0.6 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.6 }}
                  className="flex items-center gap-1 rounded-full border border-white/10 py-0.5 pr-1 pl-2.5 text-xs text-zinc-500 line-through"
                >
                  {t.title}
                  <button
                    type="button"
                    aria-label={`Un-pop "${t.title}"`}
                    onClick={() => actions.toggleTask(t.id)}
                    className="rounded-full p-1 hover:bg-white/10 hover:text-zinc-200"
                  >
                    <RotateCcw className="size-3" />
                  </button>
                  {t.repeat === "none" && (
                    <button
                      type="button"
                      aria-label={`Delete "${t.title}"`}
                      onClick={() => actions.removeTask(t.id)}
                      className="rounded-full p-1 hover:bg-white/10 hover:text-zinc-200"
                    >
                      <X className="size-3" />
                    </button>
                  )}
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </div>
      )}

      <form
        className="flex flex-col gap-2"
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
            placeholder="New bubble…"
            aria-label="New task"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <Button type="submit" size="lg">
            Blow
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(["work", "chore"] as const).map((k) => (
            <Chip key={k} active={kind === k} onClick={() => setKind(k)}>
              <span
                className="mr-1.5 inline-block size-2 rounded-full"
                style={{ background: KIND[k].color }}
              />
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

function Bubble({ task, onPop }: { task: Task; onPop: () => void }) {
  const [popping, setPopping] = useState(false)
  const size = bubbleSize(task.title)
  const color = KIND[task.kind].color
  const drift = 4 + seed(task.id) * 6

  return (
    <motion.div
      layout
      className="relative"
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      exit={{ scale: 1.35, opacity: 0, transition: { duration: 0.18 } }}
      transition={{ type: "spring", stiffness: 260, damping: 16 }}
    >
      <motion.button
        type="button"
        aria-label={`Pop "${task.title}" (${KIND[task.kind].label})`}
        disabled={popping}
        onClick={() => {
          setPopping(true)
          setTimeout(onPop, 260)
        }}
        animate={
          popping
            ? { scale: [1, 1.15, 0], opacity: [1, 1, 0] }
            : { y: [0, -drift, 0, drift * 0.6, 0] }
        }
        transition={
          popping
            ? { duration: 0.26 }
            : {
                duration: 5 + seed(task.id, 7) * 3,
                repeat: Infinity,
                ease: "easeInOut",
              }
        }
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.92 }}
        className={cn(
          "grid place-items-center rounded-full p-3 text-center text-[13px] leading-tight font-medium text-white",
          "outline-none focus-visible:ring-2 focus-visible:ring-white"
        )}
        style={{
          width: size,
          height: size,
          background: `radial-gradient(circle at 30% 25%, rgba(255,255,255,0.35), transparent 28%), radial-gradient(circle at 50% 50%, ${color}22, ${color}40 70%, ${color}88)`,
          boxShadow: `inset 0 0 18px ${color}66, 0 0 24px ${color}33`,
          border: `1px solid ${color}99`,
        }}
      >
        <span className="line-clamp-3">{task.title}</span>
        {task.repeat !== "none" && (
          <span className="absolute bottom-2 text-[9px] tracking-widest text-white/50 uppercase">
            {task.repeat}
          </span>
        )}
      </motion.button>
      {popping && <Burst color={color} />}
    </motion.div>
  )
}

function Burst({ color }: { color: string }) {
  return (
    <div className="pointer-events-none absolute inset-0 grid place-items-center">
      {Array.from({ length: 10 }, (_, i) => {
        const a = (i / 10) * Math.PI * 2
        return (
          <motion.span
            key={i}
            className="absolute size-2 rounded-full"
            style={{ background: color }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{
              x: Math.cos(a) * 70,
              y: Math.sin(a) * 70,
              opacity: 0,
              scale: 0.3,
            }}
            transition={{ duration: 0.5, ease: "easeOut" }}
          />
        )
      })}
    </div>
  )
}
