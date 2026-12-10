"use client"

import { Droplet, Dumbbell } from "lucide-react"

import { RollingText } from "@/components/dashboard/motion"
import { Card, Chip, SectionTitle } from "@/components/dashboard/ui"
import { Button } from "@/components/ui/button"
import { PHASE_INFO, cycleStatus, periodDays } from "@/lib/cycle"
import {
  addDays,
  formatShort,
  fromISODate,
  relativeDays,
  weekdayIndex,
} from "@/lib/dates"
import type { CycleSettings, Flow } from "@/lib/types"
import { EMPTY_LOG, type AppActions } from "@/lib/use-app-data"
import { cn } from "@/lib/utils"

const FLOWS: Flow[] = ["none", "light", "medium", "heavy"]
const MOODS = ["😊 Good", "😐 Okay", "😔 Low", "😤 Irritable", "😰 Anxious"]
const SYMPTOMS = [
  "Cramps",
  "Bloating",
  "Headache",
  "Back pain",
  "Tender breasts",
  "Acne",
  "Cravings",
  "Fatigue",
]

export function CyclePanel({
  cycle,
  today,
  actions,
}: {
  cycle: CycleSettings
  today: string
  actions: Pick<AppActions, "logPeriodStart" | "updateDayLog">
}) {
  const status = cycleStatus(cycle, today)
  const log = { ...EMPTY_LOG, ...cycle.logs[today] }

  // Five weeks, Monday-first, with today in the second row.
  const gridStart = addDays(today, -weekdayIndex(today) - 7)
  const days = Array.from({ length: 35 }, (_, i) => addDays(gridStart, i))
  const { logged, predicted } = periodDays(cycle, days.at(-1)!)

  return (
    <div className="flex flex-col gap-5">
      {status ? (
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs tracking-wider text-zinc-500 uppercase">
              Cycle day
            </p>
            <p className="text-4xl font-semibold text-rose-300 tabular-nums">
              <RollingText value={status.day} />
              <span className="ml-1 text-base font-normal text-zinc-500">
                / {status.cycleLength}
              </span>
            </p>
            <p className="mt-1 text-sm text-zinc-300">
              {PHASE_INFO[status.phase].label} phase
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs tracking-wider text-zinc-500 uppercase">
              Next period
            </p>
            <p
              className={cn(
                "text-lg font-medium",
                status.late ? "text-amber-300" : "text-zinc-100"
              )}
            >
              {status.late
                ? `${-status.daysUntilNext} days late`
                : relativeDays(status.daysUntilNext)}
            </p>
            <p className="text-xs text-zinc-500">
              {formatShort(status.nextStart)}
            </p>
          </div>
        </div>
      ) : (
        <p className="text-sm text-zinc-400">
          Log the first day of your last period to start predictions.
        </p>
      )}

      {status && (
        <Card className="flex gap-3 border-rose-400/20 bg-rose-400/[0.06]">
          <Dumbbell
            className="mt-0.5 size-4 shrink-0 text-rose-300"
            aria-hidden="true"
          />
          <div className="text-sm">
            <p className="font-medium text-rose-100">Training this phase</p>
            <p className="mt-0.5 text-zinc-400">
              {PHASE_INFO[status.phase].gym}
            </p>
          </div>
        </Card>
      )}

      <div>
        <SectionTitle
          right={
            <Button
              size="sm"
              variant="outline"
              onClick={() => actions.logPeriodStart(today)}
              disabled={cycle.starts.includes(today)}
            >
              <Droplet className="text-rose-400" />
              {cycle.starts.includes(today)
                ? "Logged today"
                : "Period started today"}
            </Button>
          }
        >
          Calendar
        </SectionTitle>
        <div className="grid grid-cols-7 gap-1 text-center">
          {["M", "T", "W", "T", "F", "S", "S"].map((d, i) => (
            <span key={i} className="pb-1 text-[10px] text-zinc-600">
              {d}
            </span>
          ))}
          {days.map((d) => {
            const isToday = d === today
            const isLogged = logged.has(d)
            const isPredicted = predicted.has(d)
            return (
              <div
                key={d}
                title={formatShort(d)}
                className={cn(
                  "grid h-9 place-items-center rounded-lg text-xs tabular-nums",
                  isLogged && "bg-rose-500/80 font-medium text-white",
                  isPredicted &&
                    "border border-dashed border-rose-400/60 text-rose-300",
                  !isLogged && !isPredicted && d < today && "text-zinc-600",
                  !isLogged && !isPredicted && d >= today && "text-zinc-300",
                  isToday && "ring-2 ring-zinc-100"
                )}
              >
                {fromISODate(d).getDate()}
              </div>
            )
          })}
        </div>
        <div className="mt-2 flex gap-4 text-[11px] text-zinc-500">
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-rose-500/80" /> Period
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm border border-dashed border-rose-400/60" />
            Predicted
          </span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <SectionTitle>How are you today?</SectionTitle>
        <Row label="Flow">
          {FLOWS.map((f) => (
            <Chip
              key={f}
              tone="rose"
              active={log.flow === f}
              onClick={() => actions.updateDayLog(today, { flow: f })}
            >
              {f[0].toUpperCase() + f.slice(1)}
            </Chip>
          ))}
        </Row>
        <Row label="Mood">
          {MOODS.map((m) => (
            <Chip
              key={m}
              tone="rose"
              active={log.mood === m}
              onClick={() =>
                actions.updateDayLog(today, {
                  mood: log.mood === m ? null : m,
                })
              }
            >
              {m}
            </Chip>
          ))}
        </Row>
        <Row label="Energy">
          {[1, 2, 3, 4, 5].map((n) => (
            <Chip
              key={n}
              tone="rose"
              active={log.energy === n}
              aria-label={`Energy ${n} of 5`}
              onClick={() =>
                actions.updateDayLog(today, {
                  energy: log.energy === n ? null : n,
                })
              }
              className="w-8 px-0"
            >
              {n}
            </Chip>
          ))}
        </Row>
        <Row label="Symptoms">
          {SYMPTOMS.map((s) => {
            const on = log.symptoms.includes(s)
            return (
              <Chip
                key={s}
                tone="rose"
                active={on}
                onClick={() =>
                  actions.updateDayLog(today, {
                    symptoms: on
                      ? log.symptoms.filter((x) => x !== s)
                      : [...log.symptoms, s],
                  })
                }
              >
                {s}
              </Chip>
            )
          })}
        </Row>
      </div>
    </div>
  )
}

function Row({
  label,
  children,
}: {
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5 sm:flex-row sm:items-start">
      <span className="w-20 shrink-0 pt-1 text-xs text-zinc-500">{label}</span>
      <div className="flex flex-wrap gap-1.5">{children}</div>
    </div>
  )
}
