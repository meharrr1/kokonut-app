/**
 * Colour palettes. The surface colours live in CSS (globals.css, keyed by
 * data-palette); the cycle colours live here because SVG drawing needs them.
 */
import { createContext, useContext } from "react"

import type { Phase } from "@/lib/cycle"

export type PaletteId =
  | "calm"
  | "midnight"
  | "aubergine"
  | "olive"
  | "cream"
  | "forest"

export interface Palette {
  id: PaletteId
  name: string
  /** Two colours per phase; the cycle spectrum is built from these. */
  phase: Record<Phase, [string, string]>
}

export const PALETTES: Record<PaletteId, Palette> = {
  // Muted: every cycle colour shares the same softness and lightness.
  calm: {
    id: "calm",
    name: "Calm Aubergine",
    phase: {
      menstrual: ["#b8687e", "#cf8c9d"],
      follicular: ["#a6879f", "#c2a7bb"],
      ovulatory: ["#9da35f", "#bcc184"],
      luteal: ["#7c7299", "#9d94b8"],
    },
  },
  midnight: {
    id: "midnight",
    name: "Midnight",
    phase: {
      menstrual: ["#ff2d55", "#ff4f8b"],
      follicular: ["#ff8a3d", "#ffd166"],
      ovulatory: ["#9be07a", "#2ed3b7"],
      luteal: ["#4d8bff", "#b44dff"],
    },
  },
  aubergine: {
    id: "aubergine",
    name: "Aubergine Velvet",
    phase: {
      menstrual: ["#d81b60", "#ff5c8d"],
      follicular: ["#e89b3a", "#f8c662"],
      ovulatory: ["#9fb52a", "#d4e157"],
      luteal: ["#6a5fa8", "#a99be6"],
    },
  },
  olive: {
    id: "olive",
    name: "Olive Grove",
    phase: {
      menstrual: ["#7a1745", "#b0245f"],
      follicular: ["#f8c662", "#ffe29a"],
      ovulatory: ["#e6ee9c", "#f9fbe7"],
      luteal: ["#3d2a5c", "#6a5aa6"],
    },
  },
  cream: {
    id: "cream",
    name: "Saffron Cream",
    phase: {
      menstrual: ["#9c1b4f", "#d0306d"],
      follicular: ["#d98b0f", "#f0b23e"],
      ovulatory: ["#6b7a12", "#94a826"],
      luteal: ["#3f3670", "#6a5fa8"],
    },
  },
  forest: {
    id: "forest",
    name: "Forest & Saffron",
    phase: {
      menstrual: ["#c2185b", "#e05a8a"],
      follicular: ["#f8c662", "#ffdf8f"],
      ovulatory: ["#8fbf5a", "#c5e17a"],
      luteal: ["#595082", "#8c7fd1"],
    },
  },
}

export const PaletteContext = createContext<Palette>(PALETTES.midnight)

export function usePalette() {
  return useContext(PaletteContext)
}

/** Hormone curve colours drawn from the palette's phase colours. */
export function hormoneColors(p: Palette) {
  return {
    estrogen: p.phase.menstrual[1],
    progesterone: p.phase.luteal[1],
    lh: p.phase.ovulatory[1],
    fsh: p.phase.follicular[0],
    testosterone: p.phase.follicular[1],
  }
}
