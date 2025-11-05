"use client"

import { useMemo } from "react"
import { calculateHabitStats } from "@/lib/habit-analytics"
import type { HabitData } from "@/src/types"

/**
 * Hook for derived metrics and trend data
 * Follows the hook convention pattern from Modularize.md
 */
export function useHabitAnalytics(habitData: HabitData) {
  const stats = useMemo(() => {
    return calculateHabitStats(habitData)
  }, [habitData])

  const totalCompletions = useMemo(() => {
    return Object.values(habitData).reduce((sum, habits) => sum + habits.length, 0)
  }, [habitData])

  const completionRate = useMemo(() => {
    if (stats.length === 0) return 0
    const totalPossible = stats.length * 7 // Assuming weekly tracking
    return (totalCompletions / totalPossible) * 100
  }, [stats, totalCompletions])

  const topHabits = useMemo(() => {
    return [...stats].sort((a, b) => b.totalCompletions - a.totalCompletions).slice(0, 5)
  }, [stats])

  return {
    stats,
    totalCompletions,
    completionRate,
    topHabits,
  }
}
