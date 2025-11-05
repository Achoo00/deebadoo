"use client"

import { useCallback } from "react"
import { habitRepository } from "@/src/data/habitRepository"
import { logger } from "@/src/shared/lib/logger"
import type { HabitData } from "@/src/types"

/**
 * Main hook for habit CRUD operations and reactive state
 * Follows the hook convention pattern from Modularize.md
 */
export function useHabits(habitData: HabitData, onUpdate: (data: HabitData) => void) {
  const addCompletion = useCallback(
    async (habitName: string, date: string) => {
      try {
        logger.debug("Adding habit completion", { habitName, date })
        const updatedData = await habitRepository.addCompletion(habitName, date, habitData)
        onUpdate(updatedData)
        logger.info("Habit completion added", { habitName, date })
      } catch (error) {
        logger.error(error as Error, { action: "addCompletion", habitName, date })
        throw error
      }
    },
    [habitData, onUpdate],
  )

  const removeCompletion = useCallback(
    async (habitName: string, date: string) => {
      try {
        logger.debug("Removing habit completion", { habitName, date })
        const updatedData = await habitRepository.removeCompletion(habitName, date, habitData)
        onUpdate(updatedData)
        logger.info("Habit completion removed", { habitName, date })
      } catch (error) {
        logger.error(error as Error, { action: "removeCompletion", habitName, date })
        throw error
      }
    },
    [habitData, onUpdate],
  )

  const bulkComplete = useCallback(
    async (habitNames: string[], date: string) => {
      try {
        logger.debug("Bulk completing habits", { count: habitNames.length, date })
        const updatedData = await habitRepository.bulkComplete(habitNames, date, habitData)
        onUpdate(updatedData)
        logger.info("Habits bulk completed", { count: habitNames.length, date })
      } catch (error) {
        logger.error(error as Error, { action: "bulkComplete", count: habitNames.length, date })
        throw error
      }
    },
    [habitData, onUpdate],
  )

  return {
    addCompletion,
    removeCompletion,
    bulkComplete,
  }
}
