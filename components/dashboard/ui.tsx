"use client"

import { motion } from "motion/react"

import { cn } from "@/lib/utils"

/** A quiet text toggle: grey when off, white with a soft glow when on. */
export function Chip({
  active,
  className,
  ...props
}: React.ComponentProps<typeof motion.button> & { active?: boolean }) {
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.92 }}
      aria-pressed={active}
      className={cn(
        "inline-flex items-center rounded-full px-3 py-1 text-xs transition-all duration-300",
        active
          ? "bg-white/10 text-white shadow-[0_0_18px_rgba(255,255,255,0.12)]"
          : "text-zinc-500 hover:text-zinc-200",
        className
      )}
      {...props}
    />
  )
}

/** Underline-only input, so forms stay out of the way. */
export function TextInput({
  className,
  ...props
}: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-10 min-w-0 border-b border-white/10 bg-transparent px-1 text-sm text-zinc-100 [color-scheme:dark] transition-colors outline-none placeholder:text-zinc-600 focus-visible:border-white/40",
        className
      )}
      {...props}
    />
  )
}

/** A soft round action button with a glow in the section color. */
export function GlowButton({
  color,
  className,
  ...props
}: React.ComponentProps<typeof motion.button> & { color: string }) {
  return (
    <motion.button
      type="button"
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.9 }}
      className={cn(
        "grid size-16 place-items-center rounded-full border text-white",
        className
      )}
      style={{
        borderColor: `${color}66`,
        boxShadow: `0 0 30px ${color}40, inset 0 0 16px ${color}30`,
      }}
      {...props}
    />
  )
}
