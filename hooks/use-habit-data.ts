"use client"

import { useState, useCallback } from "react"
import { calculateHabitStats } from "@/lib/habit-analytics"
import { validateHabitData } from "@/lib/validation"
import type { HabitData, HabitStats, FileUploadResult } from "@/lib/types"

export function useHabitData() {
  const [habitData, setHabitData] = useState<HabitData>({}) // Store raw habit data
  const [habitStats, setHabitStats] = useState<HabitStats[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)

  const recalculateStats = useCallback((data: HabitData) => {
    const stats = calculateHabitStats(data)
    setHabitStats(stats)
  }, [])

  const processFile = useCallback(
    async (file: File): Promise<FileUploadResult> => {
      setIsLoading(true)
      setError(null)
      setFileName(file.name)

      try {
        const text = await file.text()
        const data = JSON.parse(text)

        // Validate the JSON structure
        const validation = validateHabitData(data)
        if (!validation.isValid) {
          throw new Error(validation.error)
        }

        const newHabitData: HabitData = data.habitData || data // Handle both formats
        setHabitData(newHabitData) // Store raw data
        recalculateStats(newHabitData) // Calculate stats from raw data

        return { success: true, data: calculateHabitStats(newHabitData) }
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : "Failed to process file"
        setError(errorMessage)
        setHabitData({}) // Reset raw data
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
      setHabitData((prevData) => {
        const newData = { ...prevData }
        if (!newData[date]) {
          newData[date] = []
        }
        if (!newData[date].includes(habitName)) {
          newData[date] = [...newData[date], habitName]
        }
        recalculateStats(newData)
        return newData
      })
    },
    [recalculateStats],
  )

  const removeCompletion = useCallback(
    (habitName: string, date: string) => {
      setHabitData((prevData) => {
        const newData = { ...prevData }
        if (newData[date]) {
          newData[date] = newData[date].filter((name) => name !== habitName)
          if (newData[date].length === 0) {
            delete newData[date]
          }
        }
        recalculateStats(newData)
        return newData
      })
    },
    [recalculateStats],
  )

  const bulkComplete = useCallback(
    (habitNames: string[], date: string) => {
      setHabitData((prevData) => {
        const newData = { ...prevData }
        if (!newData[date]) {
          newData[date] = []
        }

        habitNames.forEach((habitName) => {
          if (!newData[date].includes(habitName)) {
            newData[date].push(habitName)
          }
        })

        recalculateStats(newData)
        return newData
      })
    },
    [recalculateStats],
  )

  const resetData = useCallback(() => {
    setHabitData({}) // Reset raw data
    setHabitStats([])
    setError(null)
    setFileName(null)
  }, [])

  return {
    habitData, // Export raw habit data
    habitStats,
    isLoading,
    error,
    fileName,
    processFile,
    resetData,
    addCompletion, // Export completion functions
    removeCompletion,
    bulkComplete,
  }
}
