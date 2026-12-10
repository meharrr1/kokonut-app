"use client"

import { Bomb, Check, Plus, Undo2, X } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"

import { Chip, TextInput } from "@/components/dashboard/ui"
import { Button } from "@/components/ui/button"
import { addDays, diffDays, formatShort, relativeDays } from "@/lib/dates"
import type { Deadline } from "@/lib/types"
import type { AppActions } from "@/lib/use-app-data"
import { cn } from "@/lib/utils"

/** A fuse shows the next two weeks; anything further sits at full length. */
const HORIZON = 14
const W = 300
const H = 24
const wave = (x: number) => H / 2 + Math.sin(x / 14) * 5
const FUSE_PATH = Array.from({ length: 61 }, (_, i) => {
  const x = (i / 60) * W
  return `${i ? "L" : "M"}${x.toFixed(1)},${wave(x).toFixed(1)}`
}).join(" ")

export function urgencyColor(days: number, done = false) {
  if (done) return "text-zinc-500"
  if (days < 0) return "text-red-400"
  if (days <= 2) return "text-orange-300"
  return "text-zinc-400"
}

export function DeadlinesPanel({
  deadlines,
  today,
  actions,
}: {
  deadlines: Deadline[]
  today: string
  actions: Pick<AppActions, "toggleDeadline" | "addDeadline" | "removeDeadline">
}) {
  const [title, setTitle] = useState("")
  const [due, setDue] = useState(addDays(today, 7))
  const [kind, setKind] = useState<Deadline["kind"]>("work")
  const sorted = [...deadlines].sort(
    (a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due)
  )

  return (
    <div className="flex flex-col gap-4">
      <ul className="flex flex-col gap-3">
        <AnimatePresence initial={false}>
          {sorted.map((d) => (
            <motion.li
              key={d.id}
              layout
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, x: -30 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
            >
              <Fuse d={d} days={diffDays(today, d.due)} actions={actions} />
            </motion.li>
          ))}
        </AnimatePresence>
        {sorted.length === 0 && (
          <li className="py-8 text-center text-sm text-zinc-500">
            No fuses lit. Add a deadline below.
          </li>
        )}
      </ul>

      <form
        className="flex flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim() || !due) return
          actions.addDeadline({ title: title.trim(), due, kind })
          setTitle("")
        }}
      >
        <TextInput
          placeholder="Light a new fuse…"
          aria-label="New deadline"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="flex flex-wrap items-center gap-2">
          <TextInput
            type="date"
            aria-label="Due date"
            className="w-40"
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
          {(["work", "personal"] as const).map((k) => (
            <Chip key={k} active={kind === k} onClick={() => setKind(k)}>
              {k === "work" ? "Work" : "Personal"}
            </Chip>
          ))}
          <Button type="submit" size="lg" className="ml-auto">
            <Plus /> Light it
          </Button>
        </div>
      </form>
    </div>
  )
}

function Fuse({
  d,
  days,
  actions,
}: {
  d: Deadline
  days: number
  actions: Pick<AppActions, "toggleDeadline" | "removeDeadline">
}) {
  const exploded = !d.done && days < 0
  // Fraction of fuse still unburnt.
  const left = d.done ? 1 : Math.max(0, Math.min(1, days / HORIZON))
  const sparkX = (1 - left) * W
  const hot = !d.done && days <= 2

  return (
    <div
      className={cn(
        "group rounded-2xl border p-3 transition-colors",
        exploded
          ? "border-red-500/40 bg-red-500/[0.06]"
          : "border-white/[0.07] bg-white/[0.02]"
      )}
    >
      <div className="flex items-baseline justify-between gap-3">
        <p
          className={cn(
            "min-w-0 truncate text-sm font-medium",
            d.done ? "text-zinc-500 line-through" : "text-zinc-100"
          )}
        >
          {d.title}
          <span className="ml-2 text-[10px] tracking-widest text-zinc-600 uppercase">
            {d.kind}
          </span>
        </p>
        <span
          className={cn(
            "shrink-0 text-xs font-semibold tabular-nums",
            urgencyColor(days, d.done)
          )}
        >
          {d.done ? "Defused" : exploded ? "BOOM 💥" : relativeDays(days)}
        </span>
      </div>

      <div className="mt-1 flex items-center gap-2">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto max-h-10 min-w-0 flex-1 overflow-visible"
          aria-hidden="true"
        >
          {/* Ash: the part already burnt. */}
          <path
            d={FUSE_PATH}
            fill="none"
            stroke="#3f3f46"
            strokeWidth="2"
            strokeDasharray="2 4"
          />
          {/* Unburnt fuse. */}
          <motion.path
            d={FUSE_PATH}
            fill="none"
            stroke={d.done ? "#52525b" : hot ? "#fb923c" : "#f59e0b"}
            strokeWidth="3"
            strokeLinecap="round"
            pathLength={1}
            initial={{ strokeDasharray: "0 1", strokeDashoffset: 0 }}
            animate={{
              strokeDasharray: `${left} 1`,
              strokeDashoffset: -(1 - left),
            }}
            transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
          />
          {!d.done && !exploded && (
            <motion.g
              initial={{ x: W, opacity: 0 }}
              animate={{ x: sparkX, opacity: 1 }}
              transition={{ duration: 0.9, ease: [0.23, 1, 0.32, 1] }}
            >
              <motion.circle
                cy={wave(sparkX)}
                r={hot ? 7 : 5}
                fill={hot ? "#fdba74" : "#fde68a"}
                style={{ filter: "blur(3px)" }}
                animate={{
                  opacity: [0.5, 1, 0.6, 1],
                  scale: [1, 1.3, 0.9, 1.2],
                }}
                transition={{ duration: hot ? 0.4 : 0.8, repeat: Infinity }}
              />
              <circle cy={wave(sparkX)} r="2.5" fill="#fff" />
            </motion.g>
          )}
        </svg>
        <motion.div
          animate={
            exploded
              ? { rotate: [0, -12, 12, 0], scale: [1, 1.2, 1] }
              : hot && !d.done
                ? { rotate: [0, -4, 4, 0] }
                : {}
          }
          transition={{
            duration: exploded ? 0.6 : 0.3,
            repeat: Infinity,
            repeatDelay: exploded ? 1.5 : 0.2,
          }}
        >
          <Bomb
            className={cn(
              "size-5",
              d.done
                ? "text-zinc-600"
                : exploded
                  ? "text-red-400"
                  : "text-zinc-300"
            )}
          />
        </motion.div>
      </div>

      <div className="mt-1 flex items-center justify-between">
        <span className="text-[11px] text-zinc-600">{formatShort(d.due)}</span>
        <div className="flex gap-1">
          <Button
            size="xs"
            variant="ghost"
            onClick={() => actions.toggleDeadline(d.id)}
            className="text-zinc-400"
          >
            {d.done ? <Undo2 /> : <Check />}
            {d.done ? "Relight" : "Defuse"}
          </Button>
          <Button
            size="icon-xs"
            variant="ghost"
            aria-label={`Delete "${d.title}"`}
            onClick={() => actions.removeDeadline(d.id)}
            className="text-zinc-600"
          >
            <X />
          </Button>
        </div>
      </div>
    </div>
  )
}
