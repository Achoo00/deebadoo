"use client"

import { useState, useCallback } from "react"
import { calculateHabitStats } from "@/lib/habit-analytics"
import { validateHabitData } from "@/lib/validation"
import type { HabitData, HabitStats, FileUploadResult } from "@/lib/types"

export function useHabitData() {
  const [habitStats, setHabitStats] = useState<HabitStats[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)

  const processFile = useCallback(async (file: File): Promise<FileUploadResult> => {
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

      const habitData: HabitData = data.habitData
      const stats = calculateHabitStats(habitData)

      setHabitStats(stats)
      return { success: true, data: stats }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "Failed to process file"
      setError(errorMessage)
      setHabitStats([])
      return { success: false, error: errorMessage }
    } finally {
      setIsLoading(false)
    }
  }, [])

  const resetData = useCallback(() => {
    setHabitStats([])
    setError(null)
    setFileName(null)
  }, [])

  return {
    habitStats,
    isLoading,
    error,
    fileName,
    processFile,
    resetData,
  }
}
