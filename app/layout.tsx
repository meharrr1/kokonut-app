import type { Metadata, Viewport } from "next"
import { Figtree, Fraunces, Geist_Mono, Space_Mono } from "next/font/google"

import "./globals.css"
import { ThemeProvider } from "@/components/theme-provider"
import { cn } from "@/lib/utils";

const body = Figtree({ subsets: ["latin"], variable: "--font-sans" })

const display = Fraunces({
  subsets: ["latin"],
  style: ["normal", "italic"],
  axes: ["opsz"],
  variable: "--font-fraunces",
})

const label = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-space-mono",
})

const fontMono = Geist_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
})

export const metadata: Metadata = {
  title: "Daily",
  description: "Tasks, chores, deadlines, cycle and gym in one place.",
}

export const viewport: Viewport = {
  themeColor: "#000000",
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={cn("antialiased", fontMono.variable, display.variable, label.variable, "font-sans", body.variable)}
    >
      <body>
        <ThemeProvider defaultTheme="dark" enableSystem={false}>{children}</ThemeProvider>
      </body>
    </html>
  )
}
