"use client"

import { useState, useCallback, useMemo } from "react"
import { calculateHabitXPStats, calculateCategoryXP, calculateLevelFromXP } from "@/lib/xp-system"
import type { HabitCategoryMapping, Category, HabitStats, HabitData } from "@/lib/types"

export function useXPSystem(
  habitData: HabitData | null, // Added habitData parameter for raw completion data
  habitStats: HabitStats[], // Moved habitStats to second parameter
  habitMappings: HabitCategoryMapping[],
  categories: Category[],
) {
  const [levelUpNotifications, setLevelUpNotifications] = useState<Array<{ categoryId: string; newLevel: number }>>([])

  const habitXPStats = useMemo(() => {
    if (!habitStats || habitStats.length === 0 || !habitData) return []

    return habitMappings
      .map((mapping) => {
        const habitStat = habitStats.find((stat) => stat.habitName === mapping.habitName)
        if (!habitStat) return null

        return calculateHabitXPStats(mapping.habitName, habitData, mapping, habitStat)
      })
      .filter(Boolean) as any[]
  }, [habitData, habitStats, habitMappings]) // Added habitData to dependencies

  const categoryXPStats = useMemo(() => {
    return categories.map((category) => calculateCategoryXP(category.id, habitXPStats))
  }, [categories, habitXPStats])

  const totalXP = useMemo(() => {
    return habitXPStats.reduce((sum, habit) => sum + habit.totalXP, 0)
  }, [habitXPStats])

  const overallLevel = useMemo(() => {
    return calculateLevelFromXP(totalXP)
  }, [totalXP])

  const addLevelUpNotification = useCallback((categoryId: string, newLevel: number) => {
    setLevelUpNotifications((prev) => [...prev, { categoryId, newLevel }])

    // Auto-remove notification after 5 seconds
    setTimeout(() => {
      setLevelUpNotifications((prev) =>
        prev.filter((notif) => !(notif.categoryId === categoryId && notif.newLevel === newLevel)),
      )
    }, 5000)
  }, [])

  const dismissLevelUpNotification = useCallback((categoryId: string, level: number) => {
    setLevelUpNotifications((prev) =>
      prev.filter((notif) => !(notif.categoryId === categoryId && notif.newLevel === level)),
    )
  }, [])

  const getTopCategories = useCallback(
    (limit = 5) => {
      return [...categoryXPStats].sort((a, b) => b.totalXP - a.totalXP).slice(0, limit)
    },
    [categoryXPStats],
  )

  const getTopHabits = useCallback(
    (limit = 5) => {
      return [...habitXPStats].sort((a, b) => b.totalXP - a.totalXP).slice(0, limit)
    },
    [habitXPStats],
  )

  return {
    habitXPStats,
    categoryXPStats,
    totalXP,
    overallLevel,
    levelUpNotifications,
    addLevelUpNotification,
    dismissLevelUpNotification,
    getTopCategories,
    getTopHabits,
  }
}
