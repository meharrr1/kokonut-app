"use client"

import { motion } from "motion/react"

import { cn } from "@/lib/utils"

export function Chip({
  active,
  className,
  ...props
}: React.ComponentProps<typeof motion.button> & { active?: boolean }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      transition={{ type: "spring", stiffness: 600, damping: 30 }}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs font-medium transition-colors",
        active
          ? "bg-white text-black"
          : "bg-white/[0.06] text-zinc-400 hover:bg-white/10 hover:text-zinc-200",
        className
      )}
      {...props}
    />
  )
}

export function TextInput({
  className,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-9 min-w-0 rounded-xl border border-white/[0.1] bg-white/[0.03] px-3 text-sm text-zinc-100 [color-scheme:dark] outline-none placeholder:text-zinc-600 focus-visible:border-white/30",
        className
      )}
      {...props}
    />
  )
}
