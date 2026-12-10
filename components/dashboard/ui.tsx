"use client"

import { AnimatePresence, motion } from "motion/react"

import { cn } from "@/lib/utils"

/** Small shared building blocks for the dashboard. */

export function Card({ className, ...props }: React.ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "rounded-2xl border border-white/[0.06] bg-zinc-900/60 p-4",
        className
      )}
      {...props}
    />
  )
}

export function Chip({
  active,
  className,
  tone = "zinc",
  ...props
}: React.ComponentProps<typeof motion.button> & {
  active?: boolean
  tone?: "zinc" | "sky" | "violet" | "rose" | "amber" | "lime"
}) {
  const tones = {
    zinc: "bg-zinc-100 text-zinc-900",
    sky: "bg-sky-400/15 text-sky-300 ring-1 ring-sky-400/40",
    violet: "bg-violet-400/15 text-violet-300 ring-1 ring-violet-400/40",
    rose: "bg-rose-400/15 text-rose-300 ring-1 ring-rose-400/40",
    amber: "bg-amber-400/15 text-amber-300 ring-1 ring-amber-400/40",
    lime: "bg-lime-400/15 text-lime-300 ring-1 ring-lime-400/40",
  }
  return (
    <motion.button
      type="button"
      whileTap={{ scale: 0.94 }}
      transition={{ type: "spring", stiffness: 600, damping: 30 }}
      aria-pressed={active}
      className={cn(
        "rounded-full px-3 py-1 text-xs font-medium transition-colors",
        active
          ? tones[tone]
          : "bg-zinc-800/70 text-zinc-400 hover:bg-zinc-800 hover:text-zinc-200",
        className
      )}
      {...props}
    />
  )
}

export function Badge({ className, ...props }: React.ComponentProps<"span">) {
  return (
    <span
      className={cn(
        "rounded-md bg-zinc-800 px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-zinc-400 uppercase",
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
        "h-9 min-w-0 rounded-lg border border-white/[0.08] bg-zinc-950 px-3 text-sm text-zinc-100 [color-scheme:dark] outline-none placeholder:text-zinc-500 focus-visible:border-zinc-500",
        className
      )}
      {...props}
    />
  )
}

export function Checkbox({
  checked,
  onChange,
  label,
  tone = "bg-zinc-100",
}: {
  checked: boolean
  onChange: () => void
  label: string
  tone?: string
}) {
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      whileTap={{ scale: 0.85 }}
      animate={{ scale: checked ? [1, 1.15, 1] : 1 }}
      transition={{ duration: 0.3 }}
      className={cn(
        "grid size-5 shrink-0 place-items-center rounded-md border transition-colors duration-200",
        checked
          ? cn("border-transparent text-zinc-950", tone)
          : "border-zinc-600 hover:border-zinc-400"
      )}
    >
      <AnimatePresence initial={false}>
        {checked && (
          <svg key="tick" viewBox="0 0 16 16" className="size-3.5" aria-hidden="true">
            <motion.path
              d="M3.5 8.5l3 3 6-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              initial={{ pathLength: 0 }}
              animate={{ pathLength: 1 }}
              exit={{ pathLength: 0, transition: { duration: 0.1 } }}
              transition={{ duration: 0.25, ease: "easeOut" }}
            />
          </svg>
        )}
      </AnimatePresence>
    </motion.button>
  )
}

export function SectionTitle({
  children,
  right,
}: {
  children: React.ReactNode
  right?: React.ReactNode
}) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h3 className="text-xs font-medium tracking-wider text-zinc-500 uppercase">
        {children}
      </h3>
      {right}
    </div>
  )
}
