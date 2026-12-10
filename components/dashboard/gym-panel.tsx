"use client"

import { BedDouble, Dumbbell } from "lucide-react"

import { Card, SectionTitle } from "@/components/dashboard/ui"
import { PHASE_INFO, type Phase } from "@/lib/cycle"
import { WEEKDAYS, weekdayIndex } from "@/lib/dates"
import type { GymDay } from "@/lib/types"
import { cn } from "@/lib/utils"

export function GymPanel({
  gym,
  today,
  phase,
}: {
  gym: GymDay[]
  today: string
  phase: Phase | null
}) {
  const todayIdx = weekdayIndex(today)
  const todays = gym[todayIdx]
  const tomorrow = gym[(todayIdx + 1) % 7]

  return (
    <div className="flex flex-col gap-5">
      <Card className="relative overflow-hidden border-lime-400/20 bg-gradient-to-br from-lime-400/15 via-lime-400/[0.04] to-transparent">
        <p className="text-xs uppercase tracking-wider text-lime-300/80">
          Today · {WEEKDAYS[todayIdx]}
        </p>
        <p className="mt-1 text-2xl font-semibold text-zinc-50">
          {todays.focus}
        </p>
        <p className="mt-1 text-sm text-zinc-400">
          Tomorrow: {tomorrow.focus}
        </p>
        {todays.rest ? (
          <BedDouble
            className="absolute -right-2 -bottom-3 size-20 text-lime-300/10"
            aria-hidden="true"
          />
        ) : (
          <Dumbbell
            className="absolute -right-2 -bottom-3 size-20 -rotate-12 text-lime-300/10"
            aria-hidden="true"
          />
        )}
      </Card>

      {phase && !todays.rest && (
        <p className="-mt-2 text-sm text-zinc-400">
          <span className="font-medium text-rose-300">
            {PHASE_INFO[phase].label} phase:
          </span>{" "}
          {PHASE_INFO[phase].gym}
        </p>
      )}

      <div>
        <SectionTitle>This week</SectionTitle>
        <ul className="flex flex-col gap-1">
          {gym.map((g, i) => (
            <li
              key={i}
              className={cn(
                "flex items-center justify-between rounded-xl px-3 py-2 text-sm",
                i === todayIdx
                  ? "bg-lime-400/10 text-lime-200 ring-1 ring-lime-400/30"
                  : "text-zinc-300"
              )}
            >
              <span
                className={cn(
                  "w-24",
                  i === todayIdx ? "font-medium" : "text-zinc-500"
                )}
              >
                {WEEKDAYS[i]}
              </span>
              <span className={cn("flex-1", g.rest && "text-zinc-500 italic")}>
                {g.focus}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
