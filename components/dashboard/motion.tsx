"use client"

import { AnimatePresence, motion, type Transition } from "motion/react"

/** Shared Motion presets so every part of the dashboard moves the same way. */

export const SPRING: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 34,
}
export const EASE_OUT = [0.23, 1, 0.32, 1] as const

/** For list rows: slide in, glide on reorder, slide out to the left. */
export const listItem = {
  layout: true,
  initial: { opacity: 0, y: -6 },
  animate: { opacity: 1, y: 0 },
  exit: { opacity: 0, x: -24, transition: { duration: 0.18 } },
  transition: SPRING,
} as const

/** Staggered fade-up for the page sections on first load. */
export const stagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.06, delayChildren: 0.05 } },
}
export const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_OUT } },
}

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
