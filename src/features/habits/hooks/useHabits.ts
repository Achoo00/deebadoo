"use client"

import { useCallback, useState, useEffect, useMemo } from "react"
import { habitService } from "../services/repository"
import { habitProcessor } from "../services/habitProcessor"
import { fileHandler } from "../services/fileHandler"
import { useHabitStats } from "./useHabitStats"
import { useHabitValidation } from "./useHabitValidation"
import { logger } from "@/src/shared/lib/logger"
import type { HabitData, HabitStats } from "@/src/types"

interface UseHabitsProps {
  initialData?: HabitData
  onUpdate?: (data: HabitData) => void
}

/**
 * Main hook for habit CRUD operations and reactive state
 * Manages habit data, loading states, and provides CRUD operations
 */
export function useHabits({ initialData = {}, onUpdate }: UseHabitsProps = {}) {
  const [habitData, setHabitData] = useState<HabitData>(initialData)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<Error | null>(null)

  // Initialize hooks with proper typing
  const { 
    allStats,
    filteredStats,
    getHabitStats, 
    getCompletionRate,
    getCurrentStreak,
    getTotalCompletions,
    getLastCompleted,
    totalHabits,
    totalCompletions,
    averageCompletionRate
  } = useHabitStats({ 
    habitData,
    // Can add date range filtering here if needed
    // dateRange: { start: new Date('2023-01-01'), end: new Date() }
  })
  
  const { validateHabitData, validateAndParseFile } = useHabitValidation()

  // Load habits on mount
  useEffect(() => {
    const loadHabits = async () => {
      if (Object.keys(habitData).length === 0) {
        try {
          setIsLoading(true)
          const data = await habitService.loadHabits()
          const validation = validateHabitData(data)
          
          if (validation.isValid && validation.data) {
            setHabitData(validation.data)
          } else {
            throw new Error(validation.error || 'Invalid habit data format')
          }
        } catch (err) {
          const error = err instanceof Error ? err : new Error('Failed to load habits')
          setError(error)
          logger.error("Failed to load habits", { error })
        } finally {
          setIsLoading(false)
        }
      }
    }

    loadHabits()
  }, [validateHabitData])

  // Save habits whenever they change
  useEffect(() => {
    if (Object.keys(habitData).length > 0) {
      const saveHabits = async () => {
        try {
          const validation = validateHabitData(habitData)
          if (!validation.isValid) {
            throw new Error(validation.error || 'Invalid habit data')
          }
          
          await habitService.saveHabits(habitData)
          onUpdate?.(habitData)
        } catch (err) {
          setError(err instanceof Error ? err : new Error('Failed to save habits'))
          logger.error("Failed to save habits", { error: err })
        }
      }

      saveHabits()
    }
  }, [habitData, onUpdate])

  /**
   * Add a completion for a habit on a specific date
   */
  const addCompletion = useCallback(
    async (habitName: string, date: string) => {
      try {
        logger.debug("Adding habit completion", { habitName, date })
        const updatedData = await habitService.addCompletion(habitName, date, habitData)
        setHabitData(updatedData)
        logger.info("Habit completion added", { habitName, date })
      } catch (err) {
        logger.error(error as Error, { action: "addCompletion", habitName, date })
        throw error
      }
    },
    [habitData, onUpdate],
  )

  /**
   * Remove a completion for a habit on a specific date
   */
  const removeCompletion = useCallback(
    async (habitName: string, date: string) => {
      try {
        logger.debug("Removing habit completion", { habitName, date })
        const updatedData = await habitService.removeCompletion(habitName, date, habitData)
        setHabitData(updatedData)
        logger.info("Habit completion removed", { habitName, date })
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to remove habit completion')
        setError(error)
        logger.error(error, { action: "removeCompletion", habitName, date })
        throw error
      }
    },
    [habitData]
  )

  /**
   * Toggle completion status for a habit on a specific date
   */
  const toggleCompletion = useCallback(
    async (habitName: string, date: string) => {
      const isCompleted = habitProcessor.isHabitCompleted(habitName, new Date(date), habitData)
      return isCompleted 
        ? removeCompletion(habitName, date) 
        : addCompletion(habitName, date)
    },
    [addCompletion, removeCompletion, habitData]
  )

  /**
   * Import habits from a file
   */
  const importHabits = useCallback(
    async (file: File) => {
      try {
        setIsLoading(true)
        const data = await habitService.importHabits(file)
        setHabitData(data)
        logger.info("Habits imported successfully")
        return data
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to import habits')
        setError(error)
        logger.error(error, { action: "importHabits" })
        throw error
      } finally {
        setIsLoading(false)
      }
    },
    []
  )

  /**
   * Export habits to a file
   */
  const exportHabits = useCallback(
    (fileName?: string) => {
      try {
        habitService.exportHabits(habitData, fileName)
        logger.info("Habits exported successfully")
      } catch (err) {
        const error = err instanceof Error ? err : new Error('Failed to export habits')
        setError(error)
        logger.error(error, { action: "exportHabits" })
        throw error
      }
    },
    [habitData]
  )

  /**
   * Reset all habit data
   */
  const resetHabits = useCallback(async () => {
    try {
      setIsLoading(true)
      const emptyData: HabitData = {}
      await habitService.saveHabits(emptyData)
      setHabitData(emptyData)
      logger.info("Habits reset successfully")
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to reset habits')
      setError(error)
      logger.error(error, { action: "resetHabits" })
      throw error
    } finally {
      setIsLoading(false)
    }
  }, [])

  return {
    // State
    habitData,
    isLoading,
    error,
    
    // Actions
    addCompletion,
    removeCompletion,
    toggleCompletion,
    importHabits,
    exportHabits,
    resetHabits,
    
    // Helper methods
    isHabitCompleted: (habitName: string, date: Date) => 
      habitProcessor.isHabitCompleted(habitName, date, habitData),
      
    formatDate: (date: Date | string, formatStr?: string) =>
      habitProcessor.formatDate(date, formatStr)
  }

  const bulkComplete = useCallback(
    async (habitNames: string[], date: string) => {
      try {
        logger.debug("Bulk completing habits", { count: habitNames.length, date })
        let updatedData = { ...habitData }
        
        // Process each habit in sequence
        for (const habitName of habitNames) {
          updatedData = await habitService.addCompletion(habitName, date, updatedData)
        }
        
        setHabitData(updatedData)
        onUpdate?.(updatedData)
        logger.info("Habits bulk completed", { count: habitNames.length, date })
        return updatedData
      } catch (error) {
        const err = error instanceof Error ? error : new Error('Failed to bulk complete habits')
        setError(err)
        logger.error(err, { action: "bulkComplete", count: habitNames.length, date })
        throw err
      }
    },
    [habitData, onUpdate]
  )

  return {
    addCompletion,
    removeCompletion,
    bulkComplete,
  }
}
