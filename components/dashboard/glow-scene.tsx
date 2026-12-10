"use client"

import { AnimatePresence, motion } from "motion/react"

/**
 * The calm "scene" every tab is built on: a big line of type with a slow
 * breathing glow behind it. `sceneKey` cross-fades the text when it changes.
 */
export function GlowScene({
  glow,
  label,
  title,
  sub,
  sceneKey,
  pulse = 6,
  titleClassName = "text-5xl sm:text-6xl",
}: {
  glow: string
  label: React.ReactNode
  title: React.ReactNode
  sub?: React.ReactNode
  sceneKey: string
  /** Seconds per breath; shorter feels more urgent. */
  pulse?: number
  titleClassName?: string
}) {
  return (
    <div className="relative grid min-h-60 place-items-center py-10 text-center">
      <motion.div
        aria-hidden="true"
        className="absolute size-72 rounded-full"
        animate={{
          background: `radial-gradient(circle, ${glow}, transparent 65%)`,
          scale: [0.85, 1.1, 0.85],
          opacity: [0.6, 1, 0.6],
        }}
        transition={{
          background: { duration: 0.8 },
          scale: { duration: pulse, repeat: Infinity, ease: "easeInOut" },
          opacity: { duration: pulse, repeat: Infinity, ease: "easeInOut" },
        }}
      />
      <AnimatePresence mode="wait">
        <motion.div
          key={sceneKey}
          className="relative max-w-md px-4"
          initial={{ opacity: 0, y: 12, filter: "blur(6px)" }}
          animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
          exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
          transition={{ duration: 0.35 }}
        >
          <p className="font-label text-[11px] font-bold tracking-[0.3em] text-cream/70 uppercase">
            {label}
          </p>
          <div
            className={`mt-2 font-display font-medium leading-[1.05] text-cream ${titleClassName}`}
          >
            {title}
          </div>
          {sub && <div className="mt-3 text-sm text-zinc-500">{sub}</div>}
        </motion.div>
      </AnimatePresence>
    </div>
  )
}

/** Quiet uppercase caption used under the scenes. */
export function Caption({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-3 font-label text-[11px] font-bold tracking-[0.25em] text-cream/60 uppercase">
      {children}
    </p>
  )
}
