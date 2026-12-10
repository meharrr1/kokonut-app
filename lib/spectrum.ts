/**
 * Colour and drawing helpers for the cycle views: a spectrum that runs
 * red (period) -> orange -> yellow -> green (ovulation) -> blue -> violet,
 * moon-phase glyphs, and a simple hormone model for the wave chart.
 */
import type { Phase } from "@/lib/cycle"

export const PHASE_NAME: Record<Phase, string> = {
  menstrual: "Period",
  follicular: "Follicular",
  ovulatory: "Ovulation",
  luteal: "Luteal",
}

function hexToRgb(h: string) {
  const n = parseInt(h.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}

function mix(a: string, b: string, t: number) {
  const A = hexToRgb(a)
  const B = hexToRgb(b)
  const c = A.map((v, i) => Math.round(v + (B[i] - v) * t))
  return `#${c.map((v) => v.toString(16).padStart(2, "0")).join("")}`
}

/** The spectrum colour of a cycle day, built from a palette's phase colours. */
export function dayColor(
  day: number,
  length: number,
  periodLength: number,
  phase: Record<Phase, [string, string]>
) {
  const ov = length - 14
  const { menstrual: m, follicular: f, ovulatory: o, luteal: l } = phase
  const stops: [number, string][] = [
    [1, m[0]],
    [periodLength, m[1]],
    [periodLength + (ov - periodLength) * 0.45, f[0]],
    [ov - 3, f[1]],
    [ov - 1, o[0]],
    [ov + 1, o[1]],
    [ov + 5, l[0]],
    [length, l[1]],
  ]
  if (day <= stops[0][0]) return stops[0][1]
  for (let i = 1; i < stops.length; i++) {
    const [d1, c1] = stops[i]
    const [d0, c0] = stops[i - 1]
    if (day <= d1) return mix(c0, c1, d1 === d0 ? 1 : (day - d0) / (d1 - d0))
  }
  return stops.at(-1)![1]
}

/** Moon phase position for a cycle day: full on day 1, new near ovulation. */
export function moonPhaseFor(day: number, length: number) {
  return (0.5 + (day - 1) / length) % 1
}

/**
 * SVG path for the lit part of a moon of radius r centred on 0,0.
 * p: 0 = new, 0.25 = first quarter, 0.5 = full, 0.75 = last quarter.
 */
export function moonPath(r: number, p: number) {
  const a = 2 * Math.PI * p
  const rx = Math.max(0.01, Math.abs(Math.cos(a)) * r)
  const waxing = p < 0.5
  const crescent = Math.cos(a) > 0
  const outer = waxing ? 1 : 0
  const inner = crescent ? (waxing ? 0 : 1) : waxing ? 1 : 0
  return `M0,${-r} A${r},${r} 0 0 ${outer} 0,${r} A${rx},${r} 0 0 ${inner} 0,${-r}Z`
}

export const HORMONES = [
  { key: "estrogen", label: "Estrogen" },
  { key: "progesterone", label: "Progesterone" },
  { key: "lh", label: "LH" },
  { key: "fsh", label: "FSH" },
  { key: "testosterone", label: "Testosterone" },
] as const

export type HormoneKey = (typeof HORMONES)[number]["key"]

const g = (x: number, mu: number, s: number) =>
  Math.exp(-((x - mu) ** 2) / (2 * s * s))

/** Typical relative hormone levels (0-1) on a cycle day. Illustrative only. */
export function hormoneLevels(
  day: number,
  length: number
): Record<HormoneKey, number> {
  const ov = length - 14
  return {
    estrogen: 0.12 + 0.78 * g(day, ov - 1, 2.6) + 0.4 * g(day, ov + 7, 3.5),
    progesterone: 0.05 + 0.85 * g(day, ov + 7, 3.2),
    lh: 0.06 + 0.86 * g(day, ov - 0.5, 0.9),
    fsh: 0.1 + 0.3 * g(day, 2, 3) + 0.45 * g(day, ov - 0.5, 1),
    testosterone: 0.18 + 0.4 * g(day, ov, 3),
  }
}

/** Smooth path through points (Catmull-Rom converted to cubic Béziers). */
export function smoothPath(pts: [number, number][]) {
  if (pts.length < 2) return ""
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[i - 1] ?? pts[i]
    const p1 = pts[i]
    const p2 = pts[i + 1]
    const p3 = pts[i + 2] ?? p2
    const c1x = p1[0] + (p2[0] - p0[0]) / 6
    const c1y = p1[1] + (p2[1] - p0[1]) / 6
    const c2x = p2[0] - (p3[0] - p1[0]) / 6
    const c2y = p2[1] - (p3[1] - p1[1]) / 6
    d += ` C${c1x},${c1y} ${c2x},${c2y} ${p2[0]},${p2[1]}`
  }
  return d
}
