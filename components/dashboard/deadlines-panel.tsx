"use client"

import { Check, RotateCcw, X } from "lucide-react"
import { useState } from "react"

import { Caption, GlowScene } from "@/components/dashboard/glow-scene"
import { Chip, GlowButton, TextInput } from "@/components/dashboard/ui"
import { addDays, diffDays, formatShort, relativeDays } from "@/lib/dates"
import type { Deadline } from "@/lib/types"
import type { AppActions } from "@/lib/use-app-data"
import { cn } from "@/lib/utils"

/** The glow warms from calm to red as a deadline gets close. */
function heat(days: number) {
  if (days < 0)
    return { color: "#f87171", glow: "rgba(248,113,113,0.32)", pulse: 1.6 }
  if (days <= 2)
    return { color: "#fb923c", glow: "rgba(251,146,60,0.32)", pulse: 2.4 }
  if (days <= 7)
    return { color: "#fbbf24", glow: "rgba(251,191,36,0.26)", pulse: 4 }
  return { color: "#94a3b8", glow: "rgba(148,163,184,0.2)", pulse: 6 }
}

function countdown(days: number) {
  if (days < 0)
    return { big: `${-days}`, unit: -days === 1 ? "day late" : "days late" }
  if (days === 0) return { big: "Today", unit: "" }
  return { big: `${days}`, unit: days === 1 ? "day left" : "days left" }
}

/** The closest deadline as a big countdown; the rest wait quietly below. */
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
  const [pickedId, setPickedId] = useState<string | null>(null)
  const open = deadlines
    .filter((d) => !d.done)
    .sort((a, b) => a.due.localeCompare(b.due))
  const done = deadlines.filter((d) => d.done)
  const focus = open.find((d) => d.id === pickedId) ?? open[0]

  return (
    <div className="flex flex-col gap-6">
      {focus ? (
        (() => {
          const days = diffDays(today, focus.due)
          const h = heat(days)
          const c = countdown(days)
          return (
            <GlowScene
              sceneKey={focus.id}
              glow={h.glow}
              pulse={h.pulse}
              label={focus.title}
              titleClassName="text-8xl sm:text-9xl tabular-nums"
              title={<span style={{ color: h.color }}>{c.big}</span>}
              sub={`${c.unit ? `${c.unit} · ` : ""}${formatShort(focus.due)} · ${focus.kind}`}
            />
          )
        })()
      ) : (
        <GlowScene
          sceneKey="none"
          glow="rgba(148,163,184,0.2)"
          label="Deadlines"
          title="Nothing due"
          sub="Add one below and it'll count down here."
        />
      )}

      {focus && (
        <div className="flex items-center justify-center gap-6">
          <button
            type="button"
            aria-label={`Delete "${focus.title}"`}
            onClick={() => actions.removeDeadline(focus.id)}
            className="rounded-full p-2 text-zinc-600 hover:text-zinc-300"
          >
            <X className="size-4" />
          </button>
          <GlowButton
            color={heat(diffDays(today, focus.due)).color}
            aria-label={`Mark "${focus.title}" done`}
            onClick={() => {
              actions.toggleDeadline(focus.id)
              setPickedId(null)
            }}
          >
            <Check className="size-6" />
          </GlowButton>
          <span className="w-8" aria-hidden="true" />
        </div>
      )}

      {open.length > 1 && (
        <div className="mx-auto w-full max-w-sm">
          <Caption>Coming up</Caption>
          <ul className="flex flex-col">
            {open.map((d) => {
              const days = diffDays(today, d.due)
              return (
                <li key={d.id}>
                  <button
                    type="button"
                    onClick={() => setPickedId(d.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-4 py-2 text-sm transition-colors",
                      d === focus
                        ? "text-zinc-100"
                        : "text-zinc-500 hover:text-zinc-200"
                    )}
                  >
                    <span className="truncate">{d.title}</span>
                    <span
                      className="shrink-0 text-xs"
                      style={{ color: heat(days).color }}
                    >
                      {days < 0 ? `${-days}d late` : relativeDays(days)}
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}

      {done.length > 0 && (
        <div className="text-center">
          <Caption>Done</Caption>
          <div className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            {done.map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => actions.toggleDeadline(d.id)}
                aria-label={`Undo "${d.title}"`}
                className="group flex items-center gap-1 text-xs text-zinc-600 line-through hover:text-zinc-300"
              >
                {d.title}
                <RotateCcw className="size-3 opacity-0 group-hover:opacity-100" />
              </button>
            ))}
          </div>
        </div>
      )}

      <form
        className="mx-auto flex w-full max-w-sm flex-col gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim() || !due) return
          actions.addDeadline({ title: title.trim(), due, kind })
          setTitle("")
        }}
      >
        <TextInput
          placeholder="Add a deadline, press enter"
          aria-label="New deadline"
          className="text-center"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <div className="flex flex-wrap items-center justify-center gap-1">
          <TextInput
            type="date"
            aria-label="Due date"
            className="w-36 text-center text-xs"
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
          {(["work", "personal"] as const).map((k) => (
            <Chip key={k} active={kind === k} onClick={() => setKind(k)}>
              {k === "work" ? "Work" : "Personal"}
            </Chip>
          ))}
        </div>
      </form>
    </div>
  )
}
