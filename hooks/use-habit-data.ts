"use client"

import { useState, useCallback, useEffect } from "react"
import { calculateHabitStats } from "@/lib/habit-analytics"
import { validateHabitData } from "@/lib/validation"
import type { HabitData, HabitStats, FileUploadResult, HabitCategoryMapping } from "@/lib/types"
import { habitRepository } from "@/src/data"
import { logger } from "@/src/shared/lib"

const STORAGE_KEYS = {
  HABIT_DATA: "habit-tracker-data",
  FILE_NAME: "habit-tracker-filename",
}

export function useHabitData() {
  const [habitData, setHabitData] = useState<HabitData>({})
  const [habitStats, setHabitStats] = useState<HabitStats[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)

  useEffect(() => {
    try {
      const savedData = habitRepository.getAll()
      const savedFileName = habitRepository.getFileName()

      if (savedData) {
        setHabitData(savedData)
        recalculateStats(savedData)
        logger.info("Loaded habit data from repository")
      }

      if (savedFileName) {
        setFileName(savedFileName)
      }
    } catch (err) {
      logger.error(err as Error, { context: "useHabitData initialization" })
    }
  }, [])

  const recalculateStats = useCallback((data: HabitData) => {
    const stats = calculateHabitStats(data)
    setHabitStats(stats)
  }, [])

  const processFile = useCallback(
    async (file: File, onConfigurationsLoad?: (data: any) => void): Promise<FileUploadResult> => {
      console.log('processFile called with file:', file.name)
      setIsLoading(true)
      setError(null)
      setFileName(file.name)

      try {
        const text = await file.text()
        console.log('File content loaded, parsing JSON...')
        const data = JSON.parse(text)
        console.log('Parsed data:', { 
          hasHabitData: !!data.habitData,
          habitDataKeys: Object.keys(data.habitData || {}).length,
          hasCategories: !!data.categories,
          hasTags: !!data.tags,
          hasHabitMappings: !!data.habitMappings
        })

        console.log('Validating habit data...')
        const validation = validateHabitData(data)
        if (!validation.isValid) {
          console.error('Validation failed:', validation.error)
          throw new Error(validation.error)
        }
        console.log('Data validation passed')

        const newHabitData: HabitData = data.habitData || data
        console.log('Setting new habit data, count:', Object.keys(newHabitData).length)
        setHabitData(newHabitData)
        console.log('Recalculating stats...')
        recalculateStats(newHabitData)

        habitRepository.save(newHabitData)
        habitRepository.saveFileName(file.name)

        if (onConfigurationsLoad && (data.categories || data.tags || data.habitMappings)) {
          onConfigurationsLoad({
            categories: data.categories,
            tags: data.tags,
            habitMappings: data.habitMappings,
          })
        }

        logger.info("File processed successfully", { fileName: file.name })
        return { success: true, data: calculateHabitStats(newHabitData) }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to process file"
        logger.error(err as Error, { context: "processFile" })
        setError(errorMessage)
        setHabitData({})
        setHabitStats([])
        return { success: false, error: errorMessage }
      } finally {
        setIsLoading(false)
      }
    },
    [recalculateStats],
  )

  const addCompletion = useCallback(
    (habitName: string, date: string) => {
      logger.debug("Adding completion", { habitName, date })
      setHabitData((prevData) => {
        const newData = habitRepository.addCompletion(prevData, habitName, date)
        recalculateStats(newData)
        logger.info("Completion added", { habitName, date })
        return newData
      })
    },
    [recalculateStats],
  )

  const removeCompletion = useCallback(
    (habitName: string, date: string) => {
      setHabitData((prevData) => {
        const newData = habitRepository.removeCompletion(prevData, habitName, date)
        recalculateStats(newData)
        logger.info("Completion removed", { habitName, date })
        return newData
      })
    },
    [recalculateStats],
  )

  const bulkComplete = useCallback(
    (habitNames: string[], date: string) => {
      setHabitData((prevData) => {
        const newData = habitRepository.bulkComplete(prevData, habitNames, date)
        recalculateStats(newData)
        logger.info("Bulk completion added", { count: habitNames.length, date })
        return newData
      })
    },
    [recalculateStats],
  )

  const resetData = useCallback(() => {
    setHabitData({})
    setHabitStats([])
    setError(null)
    setFileName(null)

    habitRepository.clear()
    logger.info("Data reset")
  }, [])

  const addHabit = useCallback(
    (habitName: string, configuration: Partial<HabitCategoryMapping>) => {
      setHabitData((prevData) => {
        const newData = { ...prevData }
        recalculateStats(newData)
        habitRepository.save(newData)
        return newData
      })

      setHabitStats((prevStats) => {
        const existingHabit = prevStats.find((h) => h.habitName === habitName)
        if (!existingHabit) {
          const newHabit: HabitStats = {
            habitName,
            totalCompletions: 0,
            weeklyFrequency: 0,
            daysSinceLastCompletion: 999,
            completionsThisMonth: 0,
          }
          return [...prevStats, newHabit]
        }
        return prevStats
      })

      logger.info("Habit added", { habitName })
    },
    [recalculateStats],
  )

  const removeHabit = useCallback(
    (habitName: string) => {
      setHabitData((prevData) => {
        const newData = { ...prevData }
        Object.keys(newData).forEach((date) => {
          newData[date] = newData[date].filter((name) => name !== habitName)
          if (newData[date].length === 0) {
            delete newData[date]
          }
        })
        recalculateStats(newData)
        habitRepository.save(newData)
        return newData
      })

      setHabitStats((prevStats) => prevStats.filter((h) => h.habitName !== habitName))
      logger.info("Habit removed", { habitName })
    },
    [recalculateStats],
  )

  const editHabitName = useCallback(
    (oldName: string, newName: string) => {
      setHabitData((prevData) => {
        const newData = { ...prevData }
        Object.keys(newData).forEach((date) => {
          newData[date] = newData[date].map((name) => (name === oldName ? newName : name))
        })
        recalculateStats(newData)
        habitRepository.save(newData)
        return newData
      })

      setHabitStats((prevStats) =>
        prevStats.map((habit) => (habit.habitName === oldName ? { ...habit, habitName: newName } : habit)),
      )

      logger.info("Habit name edited", { oldName, newName })
    },
    [recalculateStats],
  )

  return {
    habitData,
    habitStats,
    isLoading,
    error,
    fileName,
    processFile,
    resetData,
    addCompletion,
    removeCompletion,
    bulkComplete,
    addHabit,
    removeHabit,
    editHabitName,
  }
}
