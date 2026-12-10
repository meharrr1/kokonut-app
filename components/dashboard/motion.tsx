"use client"

import { AnimatePresence, motion } from "motion/react"

/** Shared Motion presets so every part of the dashboard moves the same way. */

export const EASE_OUT = [0.23, 1, 0.32, 1] as const

/** A value that rolls up or down when it changes. */
export function RollingText({
  value,
  className,
}: {
  value: string | number
  className?: string
}) {
  return (
    <span className={`relative inline-grid overflow-hidden ${className ?? ""}`}>
      <AnimatePresence initial={false} mode="popLayout">
        <motion.span
          key={String(value)}
          initial={{ y: "70%", opacity: 0, filter: "blur(2px)" }}
          animate={{ y: 0, opacity: 1, filter: "blur(0px)" }}
          exit={{ y: "-70%", opacity: 0, filter: "blur(2px)" }}
          transition={{ duration: 0.28, ease: EASE_OUT }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  )
}
