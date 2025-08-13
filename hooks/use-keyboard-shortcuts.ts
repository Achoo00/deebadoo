"use client"

import { useEffect } from "react"

interface KeyboardShortcut {
  key: string
  ctrlKey?: boolean
  altKey?: boolean
  shiftKey?: boolean
  action: () => void
  description: string
}

export function useKeyboardShortcuts(shortcuts: KeyboardShortcut[]) {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const shortcut = shortcuts.find(
        (s) =>
          s.key.toLowerCase() === event.key.toLowerCase() &&
          !!s.ctrlKey === event.ctrlKey &&
          !!s.altKey === event.altKey &&
          !!s.shiftKey === event.shiftKey,
      )

      if (shortcut) {
        event.preventDefault()
        shortcut.action()
      }
    }

    document.addEventListener("keydown", handleKeyDown)
    return () => document.removeEventListener("keydown", handleKeyDown)
  }, [shortcuts])
}

export function useHabitTrackerShortcuts(
  activeTab: string,
  setActiveTab: (tab: string) => void,
  toggleTheme?: () => void,
) {
  const shortcuts: KeyboardShortcut[] = [
    {
      key: "1",
      altKey: true,
      action: () => setActiveTab("dashboard"),
      description: "Switch to Dashboard",
    },
    {
      key: "2",
      altKey: true,
      action: () => setActiveTab("complete"),
      description: "Switch to Complete Habits",
    },
    {
      key: "3",
      altKey: true,
      action: () => setActiveTab("categories"),
      description: "Switch to Categories",
    },
    {
      key: "4",
      altKey: true,
      action: () => setActiveTab("analytics"),
      description: "Switch to Analytics",
    },
    {
      key: "5",
      altKey: true,
      action: () => setActiveTab("heatmap"),
      description: "Switch to Heatmap",
    },
    {
      key: "6",
      altKey: true,
      action: () => setActiveTab("import-export"),
      description: "Switch to Import/Export",
    },
    {
      key: "d",
      ctrlKey: true,
      action: () => toggleTheme?.(),
      description: "Toggle Dark Mode",
    },
  ]

  useKeyboardShortcuts(shortcuts)
  return shortcuts
}
