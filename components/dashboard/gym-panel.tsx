"use client"

import { Dumbbell, Pencil } from "lucide-react"
import { AnimatePresence, motion } from "motion/react"
import { useState } from "react"

import { Chip, TextInput } from "@/components/dashboard/ui"
import HoldButton from "@/components/kokonutui/hold-button"
import { Button } from "@/components/ui/button"
import { PHASE_INFO, type Phase } from "@/lib/cycle"
import { WEEKDAYS, weekdayIndex } from "@/lib/dates"
import {
  didTrain,
  slotForFocus,
  weekDates as datesOfWeek,
  weekPlan,
} from "@/lib/gym"
import type { GymDay } from "@/lib/types"
import type { AppActions } from "@/lib/use-app-data"
import { cn } from "@/lib/utils"

const CHEERS = [
  "Show up, that's the win.",
  "Strong looks good on you.",
  "One rep at a time.",
  "Future you says thanks.",
  "Slow and steady builds it.",
]

export function GymPanel({
  gym,
  gymLog,
  today,
  phase,
  actions,
}: {
  gym: GymDay[]
  gymLog: Record<string, number>
  today: string
  phase: Phase | null
  actions: Pick<AppActions, "logWorkout" | "updateGymDay">
}) {
  const todayIdx = weekdayIndex(today)
  const [picked, setPicked] = useState(todayIdx)
  const [editing, setEditing] = useState(false)
  const plan = weekPlan(gymLog, today)
  const weekDates = datesOfWeek(today)
  const day = gym[plan[picked]]
  const isToday = picked === todayIdx
  const pickedDate = weekDates[picked]
  const doneToday = didTrain(gym, gymLog, today)
  const thisWeek = weekDates.filter((d) => didTrain(gym, gymLog, d)).length
  const planned = gym.filter((g) => !g.rest).length
  const focuses = [...new Set(gym.filter((g) => !g.rest).map((g) => g.focus))]
  const restSlot = gym.findIndex((g) => g.rest)
  const loggedSlot = gymLog[pickedDate]
  const loggedFocus =
    loggedSlot === undefined
      ? null
      : gym[loggedSlot].rest
        ? "Rest"
        : gym[loggedSlot].focus
  const logFocus = (focus: string) =>
    actions.logWorkout(
      pickedDate,
      loggedFocus === focus
        ? null
        : focus === "Rest"
          ? restSlot
          : slotForFocus(gym, gymLog, pickedDate, focus)
    )

  return (
    <div className="flex flex-col gap-6">
      <div className="relative grid min-h-56 place-items-center overflow-hidden rounded-3xl py-8 text-center">
        <motion.div
          aria-hidden="true"
          className="absolute size-64 rounded-full"
          style={{
            background: day.rest
              ? "radial-gradient(circle, rgba(148,163,184,0.25), transparent 65%)"
              : "radial-gradient(circle, rgba(163,230,53,0.28), transparent 65%)",
          }}
          animate={{ scale: [0.85, 1.1, 0.85], opacity: [0.6, 1, 0.6] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        />
        <AnimatePresence mode="wait">
          <motion.div
            key={picked}
            className="relative"
            initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
            transition={{ duration: 0.35 }}
          >
            <p className="text-[11px] tracking-[0.3em] text-zinc-500 uppercase">
              {isToday ? "Today" : WEEKDAYS[picked]}
            </p>
            <p
              className={cn(
                "mt-2 font-display text-5xl leading-[1.05] sm:text-6xl",
                day.rest ? "text-zinc-300" : "text-lime-200"
              )}
            >
              {day.focus}
            </p>
            <p className="mt-3 text-sm text-zinc-500">
              {day.rest
                ? "Rest is where the growing happens."
                : CHEERS[picked % CHEERS.length]}
            </p>
          </motion.div>
        </AnimatePresence>
      </div>

      {isToday && !day.rest && (
        <div className="flex flex-col items-center gap-3">
          {doneToday ? (
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex items-center gap-3 text-sm"
            >
              <span className="rounded-full bg-lime-300 px-4 py-2 font-medium text-black shadow-[0_0_30px_rgba(190,242,100,0.45)]">
                Workout logged
              </span>
              <button
                type="button"
                className="text-xs text-zinc-500 underline-offset-2 hover:underline"
                onClick={() => actions.logWorkout(today, null)}
              >
                undo
              </button>
            </motion.div>
          ) : (
            <HoldButton
              variant="green"
              icon={Dumbbell}
              holdingLabel="Keep going…"
              completeLabel="Nice work!"
              resetAfter={0}
              onHoldComplete={() => actions.logWorkout(today, plan[todayIdx])}
            >
              Hold to log workout
            </HoldButton>
          )}
          {phase && (
            <p className="max-w-sm text-center text-xs text-zinc-500">
              <span className="text-rose-300">{PHASE_INFO[phase].label}:</span>{" "}
              {PHASE_INFO[phase].gym}
            </p>
          )}
        </div>
      )}

      <div>
        <div className="mb-3 flex items-center justify-between">
          <p className="text-[11px] tracking-widest text-zinc-600 uppercase">
            This week · {thisWeek}/{planned} sessions
          </p>
          <Button
            size="xs"
            variant="ghost"
            className="text-zinc-500"
            onClick={() => setEditing((e) => !e)}
          >
            <Pencil /> {editing ? "Done" : "Edit split"}
          </Button>
        </div>
        <div className="flex justify-between gap-1">
          {plan.map((slot, i) => {
            const g = gym[slot]
            const done = didTrain(gym, gymLog, weekDates[i])
            return (
              <motion.button
                key={i}
                type="button"
                onClick={() => setPicked(i)}
                whileTap={{ scale: 0.9 }}
                aria-label={`${WEEKDAYS[i]}: ${g.focus}${done ? ", done" : ""}`}
                aria-pressed={picked === i}
                className="flex flex-1 flex-col items-center gap-1.5"
              >
                <span
                  className={cn(
                    "grid size-10 place-items-center rounded-full text-xs font-medium transition-all",
                    done
                      ? "bg-lime-300 text-black shadow-[0_0_16px_rgba(190,242,100,0.5)]"
                      : g.rest
                        ? "border border-dashed border-zinc-700 text-zinc-600"
                        : "border border-white/15 text-zinc-300",
                    i === todayIdx &&
                      !done &&
                      "border-lime-300/70 text-lime-200",
                    picked === i &&
                      "ring-2 ring-white/70 ring-offset-2 ring-offset-black"
                  )}
                >
                  {WEEKDAYS[i][0]}
                </span>
              </motion.button>
            )
          })}
        </div>
      </div>

      {picked <= todayIdx && (
        <div className="flex flex-col gap-2">
          <p className="text-[11px] tracking-widest text-zinc-600 uppercase">
            {isToday
              ? "What did you do today?"
              : `What did you do on ${WEEKDAYS[picked]}?`}
          </p>
          <div className="flex flex-wrap gap-2">
            {[...focuses, ...(restSlot === -1 ? [] : ["Rest"])].map((f) => (
              <Chip
                key={f}
                active={loggedFocus === f}
                onClick={() => logFocus(f)}
              >
                {f}
              </Chip>
            ))}
          </div>
          <p className="text-xs text-zinc-600">
            Did another day&apos;s workout? Pick it, and the two days swap for
            the rest of the week.
          </p>
        </div>
      )}

      <AnimatePresence>
        {editing && (
          <motion.ul
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            className="flex flex-col gap-2 overflow-hidden"
          >
            {gym.map((g, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="w-10 text-xs text-zinc-500">
                  {WEEKDAYS[i].slice(0, 3)}
                </span>
                <TextInput
                  className="flex-1"
                  aria-label={`${WEEKDAYS[i]} focus`}
                  value={g.focus}
                  disabled={g.rest}
                  onChange={(e) =>
                    actions.updateGymDay(i, { focus: e.target.value })
                  }
                />
                <Chip
                  active={g.rest}
                  onClick={() =>
                    actions.updateGymDay(i, {
                      rest: !g.rest,
                      focus: g.rest ? "" : "Rest day",
                    })
                  }
                >
                  Rest
                </Chip>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
