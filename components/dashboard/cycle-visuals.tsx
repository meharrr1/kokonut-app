"use client"

import { motion } from "motion/react"
import { useEffect, useId, useRef } from "react"

import type { CycleStatus, Phase } from "@/lib/cycle"
import {
  WEEKDAYS,
  addDays,
  diffDays,
  fromISODate,
  weekdayIndex,
} from "@/lib/dates"
import { dayInfo } from "@/lib/insights"
import {
  HORMONES,
  dayColor,
  hormoneLevels,
  moonPath,
  moonPhaseFor,
  smoothPath,
} from "@/lib/spectrum"
import { hormoneColors, usePalette } from "@/lib/palette"
import type { CycleSettings } from "@/lib/types"
import { cn } from "@/lib/utils"

/** Spaced monospace caps, the label style used across the cycle views. */
export function Mono({
  className,
  children,
}: {
  className?: string
  children: React.ReactNode
}) {
  return (
    <p
      className={cn(
        "font-label text-[11px] font-bold tracking-[0.28em] text-cream/80 uppercase",
        className
      )}
    >
      {children}
    </p>
  )
}

/** Fixed pseudo-random stars so the sky doesn't reshuffle on every render. */
const STARS = Array.from({ length: 70 }, (_, i) => {
  const r = (n: number) =>
    (((Math.sin(i * 127.1 + n * 311.7) * 43758.5453) % 1) + 1) % 1
  return {
    x: r(1) * 100,
    y: r(2) * 100,
    s: 0.6 + r(3) * 1.4,
    d: 2 + r(4) * 4,
    o: r(5) * 3,
    hue: r(6) > 0.75 ? "#ff7aa2" : r(6) > 0.5 ? "#b9a6ff" : "var(--k-star)",
  }
})

export function Starfield({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={cn("pointer-events-none absolute inset-0", className)}
    >
      {STARS.map((s, i) => (
        <motion.span
          key={i}
          className="absolute rounded-full"
          style={{
            left: `${s.x}%`,
            top: `${s.y}%`,
            width: s.s,
            height: s.s,
            background: s.hue,
          }}
          animate={{ opacity: [0.1, 0.8, 0.1] }}
          transition={{
            duration: s.d,
            delay: s.o,
            repeat: Infinity,
            ease: "easeInOut",
          }}
        />
      ))}
    </div>
  )
}

/** A small moon glyph, tinted, with a faint outline for its dark side. */
export function MoonGlyph({
  r,
  phase,
  color,
  dim,
}: {
  r: number
  phase: number
  color: string
  dim?: boolean
}) {
  const lit = (1 - Math.cos(2 * Math.PI * phase)) / 2
  return (
    <g opacity={dim ? 0.35 : 1}>
      <circle
        r={r - 0.6}
        fill={color}
        fillOpacity={0.12}
        stroke={color}
        strokeOpacity={0.7}
        strokeWidth={1.2}
      />
      {lit > 0.04 && (
        <path
          d={moonPath(r, phase)}
          fill={color}
          style={{ filter: `drop-shadow(0 0 ${r * 0.6}px ${color})` }}
        />
      )}
    </g>
  )
}

/**
 * The hero: every day of the current cycle as a tinted moon around a ring,
 * with the countdown in the middle. Tap a moon to pick that day.
 */
export function PhaseRing({
  status,
  cycle,
  selected,
  onSelect,
}: {
  status: CycleStatus
  cycle: CycleSettings
  selected: string
  onSelect: (d: string) => void
}) {
  const pal = usePalette()
  const len = status.cycleLength
  const R = 128
  const r = Math.min(9, ((Math.PI * R) / len) * 0.55)
  const days = Array.from({ length: len }, (_, i) => i + 1)
  const selDay = diffDays(status.lastStart, selected) + 1
  const until = status.daysUntilNext

  return (
    <div className="relative mx-auto aspect-square w-full max-w-[320px]">
      <svg viewBox="-160 -160 320 320" className="absolute inset-0 size-full">
        {days.map((d) => {
          const a = -Math.PI / 2 - (2 * Math.PI * (d - 1)) / len
          const x = R * Math.cos(a)
          const y = R * Math.sin(a)
          const color = dayColor(d, len, cycle.periodLength, pal.phase)
          const isToday = d === status.day
          const isSel = d === selDay
          const date = addDays(status.lastStart, d - 1)
          return (
            <motion.g
              key={d}
              initial={{ opacity: 0, scale: 0.2 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{
                delay: 0.15 + d * 0.018,
                type: "spring",
                stiffness: 260,
                damping: 18,
              }}
              style={{ x, y }}
              className="cursor-pointer"
              onClick={() => onSelect(date)}
              role="button"
              aria-label={`Cycle day ${d}`}
            >
              <circle r={r + 6} fill="transparent" />
              <MoonGlyph r={r} phase={moonPhaseFor(d, len)} color={color} />
              {isToday && (
                <motion.circle
                  r={r + 5.5}
                  fill="none"
                  style={{ stroke: "var(--k-cream)" }}
                  strokeWidth={1.6}
                  animate={{ opacity: [0.6, 1, 0.6] }}
                  transition={{ duration: 2.4, repeat: Infinity }}
                />
              )}
              {isSel && !isToday && (
                <circle
                  r={r + 5.5}
                  fill="none"
                  style={{ stroke: "var(--k-cream)" }}
                  strokeOpacity={0.5}
                  strokeDasharray="2 3"
                />
              )}
            </motion.g>
          )
        })}
      </svg>
      <div className="pointer-events-none absolute inset-0 grid place-items-center text-center">
        <div>
          <Mono>{status.late ? "Period is" : "Period in"}</Mono>
          <motion.p
            key={until}
            initial={{ opacity: 0, y: 8, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.6, delay: 0.3 }}
            className="mt-2 font-display text-5xl font-medium text-cream"
          >
            {status.late
              ? `${-until} ${-until === 1 ? "Day" : "Days"} late`
              : until === 0
                ? "Today"
                : `${until} ${until === 1 ? "Day" : "Days"}`}
          </motion.p>
        </div>
      </div>
    </div>
  )
}

const COL = 46
const CHART_H = 110

/**
 * A swipeable strip of days with the typical hormone curves drawn as
 * glowing waves, and a cursor on the picked day.
 */
export function HormoneStrip({
  cycle,
  today,
  selected,
  onSelect,
  logged,
  predicted,
}: {
  cycle: CycleSettings
  today: string
  selected: string
  onSelect: (d: string) => void
  logged: Set<string>
  predicted: Set<string>
}) {
  const pal = usePalette()
  const uid = useId().replace(/:/g, "")
  const from = addDays(today, -21)
  const days = Array.from({ length: 50 }, (_, i) => addDays(from, i))
  const infos = days.map((d) => dayInfo(cycle, d))
  const ref = useRef<HTMLDivElement>(null)
  const width = days.length * COL
  const selIndex = days.indexOf(selected)

  // Centre today. Set scrollLeft directly: scrollIntoView would also move
  // the sliding tab track that contains this strip.
  useEffect(() => {
    const strip = ref.current
    if (strip) {
      const i = days.indexOf(today)
      strip.scrollLeft = i * COL + COL / 2 - strip.clientWidth / 2
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Each curve is split into runs of days that have cycle info, 3 samples a day.
  const curves = HORMONES.map((h) => {
    const segs: [number, number][][] = []
    let cur: [number, number][] = []
    infos.forEach((info, i) => {
      if (!info) {
        if (cur.length) segs.push(cur)
        cur = []
        return
      }
      for (const f of [0, 1 / 3, 2 / 3]) {
        const v = hormoneLevels(info.day + f, info.length)[h.key]
        cur.push([i * COL + f * COL + COL / 6, CHART_H - 6 - v * (CHART_H - 16)])
      }
    })
    if (cur.length) segs.push(cur)
    return { ...h, color: hormoneColors(pal)[h.key], segs }
  })

  return (
    <div>
      <div
        ref={ref}
        className="-mx-5 [scrollbar-width:none] overflow-x-auto px-5 [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]"
      >
        <div className="relative" style={{ width }}>
          {/* Day header: moon, weekday, date. */}
          <div className="flex">
            {days.map((d, i) => {
              const info = infos[i]
              const isToday = d === today
              const isSel = d === selected
              const color = info
                ? dayColor(info.day, info.length, cycle.periodLength, pal.phase)
                : "#6b6880"
              const hasLog =
                !!cycle.logs[d] &&
                (cycle.logs[d].symptoms.length > 0 ||
                  !!cycle.logs[d].mood ||
                  cycle.logs[d].energy !== null)
              return (
                <button
                  key={d}
                  type="button"
                  onClick={() => onSelect(d)}
                  aria-label={`${d}${isSel ? ", selected" : ""}`}
                  className="flex shrink-0 flex-col items-center gap-1 pb-2"
                  style={{ width: COL }}
                >
                  <svg viewBox="-10 -10 20 20" className="size-5">
                    <MoonGlyph
                      r={7.5}
                      phase={info ? moonPhaseFor(info.day, info.length) : 0}
                      color={color}
                      dim={!info}
                    />
                  </svg>
                  <span
                    className={cn(
                      "font-label text-[10px] tracking-wider",
                      isToday || isSel ? "text-cream" : "text-cream/45"
                    )}
                  >
                    {WEEKDAYS[weekdayIndex(d)].slice(0, 3).toUpperCase()}
                  </span>
                  <span
                    className={cn(
                      "grid h-5 min-w-7 place-items-center rounded-full px-1 font-label text-[11px] tabular-nums",
                      logged.has(d)
                        ? "bg-[#ff2d55] text-white shadow-[0_0_12px_rgba(255,45,85,0.6)]"
                        : predicted.has(d)
                          ? "text-[#ff7aa2] ring-1 ring-[#ff2d55]/70"
                          : isToday || isSel
                            ? "font-bold text-cream"
                            : "text-cream/45"
                    )}
                  >
                    {fromISODate(d).getDate()}
                  </span>
                  <span
                    className={cn(
                      "size-1 rounded-full",
                      hasLog ? "bg-cream/70" : "bg-transparent"
                    )}
                  />
                </button>
              )
            })}
          </div>

          {/* The waves. */}
          <svg
            width={width}
            height={CHART_H}
            className="block"
            onClick={(e) => {
              const box = e.currentTarget.getBoundingClientRect()
              const i = Math.floor((e.clientX - box.left) / COL)
              if (days[i]) onSelect(days[i])
            }}
          >
            <defs>
              {curves.map((c) => (
                <linearGradient
                  key={c.key}
                  id={`${uid}-${c.key}`}
                  x1="0"
                  x2="0"
                  y1="0"
                  y2="1"
                >
                  <stop offset="0%" stopColor={c.color} stopOpacity={0.45} />
                  <stop offset="100%" stopColor={c.color} stopOpacity={0} />
                </linearGradient>
              ))}
            </defs>
            {days.map((d, i) => (
              <line
                key={d}
                x1={i * COL + COL / 2}
                x2={i * COL + COL / 2}
                y1={0}
                y2={CHART_H}
                style={{ stroke: "var(--k-cream)" }}
                strokeOpacity={0.08}
              />
            ))}
            {curves.map((c) =>
              c.segs.map((pts, si) => {
                const line = smoothPath(pts)
                const area = `${line} L${pts.at(-1)![0]},${CHART_H} L${pts[0][0]},${CHART_H}Z`
                return (
                  <g key={`${c.key}-${si}`}>
                    <motion.path
                      d={area}
                      fill={`url(#${uid}-${c.key})`}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 1.2, delay: 0.4 }}
                    />
                    <motion.path
                      d={line}
                      fill="none"
                      stroke={c.color}
                      strokeWidth={1.8}
                      strokeLinecap="round"
                      style={{ filter: `drop-shadow(0 0 4px ${c.color})` }}
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 1.6, ease: [0.23, 1, 0.32, 1] }}
                    />
                  </g>
                )
              })
            )}
          </svg>

          {/* Cursor on the picked day. */}
          {selIndex >= 0 && (
            <motion.div
              aria-hidden="true"
              className="pointer-events-none absolute bottom-0 w-[2px] rounded-full bg-cream shadow-[0_0_12px_rgba(243,233,215,0.9)]"
              style={{ height: CHART_H + 8 }}
              initial={false}
              animate={{ left: selIndex * COL + COL / 2 - 1 }}
              transition={{ type: "spring", stiffness: 380, damping: 32 }}
            />
          )}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-x-4 gap-y-1.5">
        {HORMONES.map((h) => (
          <span
            key={h.key}
            className="flex items-center gap-1.5 font-label text-[10px] tracking-wider text-cream/55 uppercase"
          >
            <span
              className="h-[2px] w-3 rounded-full"
              style={{
                background: hormoneColors(pal)[h.key],
                boxShadow: `0 0 6px ${hormoneColors(pal)[h.key]}`,
              }}
            />
            {h.label}
          </span>
        ))}
      </div>
    </div>
  )
}

/** A soft glowing orb in the phase's colours, with a small moon orbiting it. */
export function PhaseOrb({ phase, size = 150 }: { phase: Phase; size?: number }) {
  const pal = usePalette()
  const [a, b] = pal.phase[phase]
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <motion.div
        className="absolute inset-0 rounded-full"
        style={{
          background: `radial-gradient(circle at 50% 50%, ${b} 0%, ${a} 38%, transparent 70%)`,
          filter: "blur(10px)",
        }}
        animate={{ scale: [0.92, 1.04, 0.92], opacity: [0.85, 1, 0.85] }}
        transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
      />
      <motion.div
        className="absolute inset-0"
        animate={{ rotate: 360 }}
        transition={{ duration: 18, repeat: Infinity, ease: "linear" }}
      >
        <span
          className="absolute top-[18%] right-[16%] size-3.5 rounded-full bg-[#1a1033] shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
        />
      </motion.div>
    </div>
  )
}
