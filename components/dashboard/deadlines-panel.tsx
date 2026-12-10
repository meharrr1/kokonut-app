"use client"

import { Plus, Trash2 } from "lucide-react"
import { AnimatePresence, LayoutGroup, motion } from "motion/react"
import { useState } from "react"

import { listItem } from "@/components/dashboard/motion"
import {
  Badge,
  Checkbox,
  Chip,
  SectionTitle,
  TextInput,
} from "@/components/dashboard/ui"
import { Button } from "@/components/ui/button"
import { addDays, diffDays, formatShort, relativeDays } from "@/lib/dates"
import type { Deadline } from "@/lib/types"
import type { AppActions } from "@/lib/use-app-data"
import { cn } from "@/lib/utils"

export function urgencyColor(days: number, done = false) {
  if (done) return "text-zinc-500"
  if (days < 0) return "text-red-400"
  if (days === 0) return "text-amber-300"
  if (days <= 3) return "text-amber-200/80"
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

  const sorted = [...deadlines].sort((a, b) => a.due.localeCompare(b.due))
  const groups = [
    {
      label: "Overdue",
      items: sorted.filter((d) => !d.done && d.due < today),
    },
    {
      label: "Next 7 days",
      items: sorted.filter(
        (d) => !d.done && d.due >= today && diffDays(today, d.due) <= 7
      ),
    },
    {
      label: "Later",
      items: sorted.filter((d) => !d.done && diffDays(today, d.due) > 7),
    },
    { label: "Done", items: sorted.filter((d) => d.done) },
  ].filter((g) => g.items.length > 0)

  return (
    <div className="flex flex-col gap-5">
      <LayoutGroup>
        <AnimatePresence initial={false} mode="popLayout">
          {groups.map((g) => (
            <motion.div
              key={g.label}
              layout
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <SectionTitle>{g.label}</SectionTitle>
              <ul className="flex flex-col gap-1.5">
                <AnimatePresence initial={false} mode="popLayout">
                  {g.items.map((d) => {
                    const days = diffDays(today, d.due)
                    return (
                      <motion.li
                        key={d.id}
                        {...listItem}
                        layoutId={d.id}
                        className={cn(
                          "group flex items-center gap-3 rounded-xl bg-zinc-950/50 px-3 py-2.5",
                          !d.done && days < 0 && "ring-1 ring-red-500/30"
                        )}
                      >
                        <Checkbox
                          checked={d.done}
                          onChange={() => actions.toggleDeadline(d.id)}
                          label={`Mark "${d.title}" ${d.done ? "not done" : "done"}`}
                          tone="bg-amber-300"
                        />
                        <div className="min-w-0 flex-1">
                          <p
                            className={cn(
                              "truncate text-sm",
                              d.done
                                ? "text-zinc-500 line-through"
                                : "text-zinc-100"
                            )}
                          >
                            {d.title}
                          </p>
                          <p className="text-xs text-zinc-500">
                            {formatShort(d.due)}
                          </p>
                        </div>
                        <Badge>{d.kind}</Badge>
                        <span
                          className={cn(
                            "w-20 text-right text-xs font-medium tabular-nums",
                            urgencyColor(days, d.done)
                          )}
                        >
                          {relativeDays(days)}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon-xs"
                          aria-label={`Delete "${d.title}"`}
                          className="text-zinc-500 opacity-0 group-hover:opacity-100 focus-visible:opacity-100 max-sm:hidden"
                          onClick={() => actions.removeDeadline(d.id)}
                        >
                          <Trash2 />
                        </Button>
                      </motion.li>
                    )
                  })}
                </AnimatePresence>
              </ul>
            </motion.div>
          ))}
        </AnimatePresence>
      </LayoutGroup>

      <form
        className="flex flex-col gap-2 rounded-xl bg-zinc-950/60 p-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (!title.trim() || !due) return
          actions.addDeadline({ title: title.trim(), due, kind })
          setTitle("")
        }}
      >
        <div className="flex gap-2">
          <TextInput
            className="flex-1"
            placeholder="Add a deadline…"
            aria-label="New deadline"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
          <TextInput
            type="date"
            aria-label="Due date"
            className="w-36"
            value={due}
            onChange={(e) => setDue(e.target.value)}
          />
          <Button type="submit" size="icon-lg" aria-label="Add deadline">
            <Plus />
          </Button>
        </div>
        <div className="flex gap-1.5">
          <Chip
            tone="amber"
            active={kind === "work"}
            onClick={() => setKind("work")}
          >
            Work
          </Chip>
          <Chip
            tone="amber"
            active={kind === "personal"}
            onClick={() => setKind("personal")}
          >
            Personal
          </Chip>
        </div>
      </form>
    </div>
  )
}
