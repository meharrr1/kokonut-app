/**
 * Colour palettes. The surface colours live in CSS (globals.css, keyed by
 * data-palette); the cycle colours live here because SVG drawing needs them.
 */
import { createContext, useContext } from "react"

import type { Phase } from "@/lib/cycle"

export type PaletteId =
  | "calm"
  | "noir"
  | "clay"
  | "twilight"
  | "dahlia"
  | "lilac"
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
  noir: {
    id: "noir",
    name: "Old Money (Bone, Merlot, Tobacco)",
    phase: {
      menstrual: ["#8c3a42", "#a8565d"],
      follicular: ["#8a5a2b", "#b07a45"],
      ovulatory: ["#6b6f4e", "#8e9369"],
      luteal: ["#3e4d63", "#5f7088"],
    },
  },
  clay: {
    id: "clay",
    name: "Mulberry Clay",
    phase: {
      menstrual: ["#6e3b46", "#94566a"],
      follicular: ["#9a4e3a", "#c06a52"],
      ovulatory: ["#5f6650", "#848b6e"],
      luteal: ["#3d4a5a", "#5d6c80"],
    },
  },
  twilight: {
    id: "twilight",
    name: "Twilight Garden",
    phase: {
      menstrual: ["#7b2d4a", "#9e4466"],
      follicular: ["#b48a2d", "#cba354"],
      ovulatory: ["#2d6a4f", "#4f8a6c"],
      luteal: ["#0d5a63", "#2f7f89"],
    },
  },
  dahlia: {
    id: "dahlia",
    name: "Dahlia Slate",
    phase: {
      menstrual: ["#7a3b43", "#9a5059"],
      follicular: ["#9f6d6c", "#c48a88"],
      ovulatory: ["#b3ab9e", "#cfc8bb"],
      luteal: ["#52646e", "#71848f"],
    },
  },
  lilac: {
    id: "lilac",
    name: "Lilac Smoke",
    phase: {
      menstrual: ["#9a6274", "#b8808f"],
      follicular: ["#7d6a87", "#9983a3"],
      ovulatory: ["#a99bb3", "#d5ccdb"],
      luteal: ["#4f4559", "#65576e"],
    },
  },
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
