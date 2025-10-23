"use client"

import { useState, useCallback, useEffect } from "react"
import { calculateHabitStats } from "@/lib/habit-analytics"
import { validateHabitData } from "@/lib/validation"
import type { HabitData, HabitStats, FileUploadResult, HabitCategoryMapping } from "@/lib/types"

const STORAGE_KEYS = {
  HABIT_DATA: "habit-tracker-data",
  FILE_NAME: "habit-tracker-filename",
}

const saveToLocalStorage = (key: string, data: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (error) {
    console.error("Failed to save to localStorage:", error)
  }
}

const loadFromLocalStorage = (key: string) => {
  try {
    const item = localStorage.getItem(key)
    return item ? JSON.parse(item) : null
  } catch (error) {
    console.error("Failed to load from localStorage:", error)
    return null
  }
}

export function useHabitData() {
  const [habitData, setHabitData] = useState<HabitData>({}) // Store raw habit data
  const [habitStats, setHabitStats] = useState<HabitStats[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [fileName, setFileName] = useState<string | null>(null)

  useEffect(() => {
    const savedData = loadFromLocalStorage(STORAGE_KEYS.HABIT_DATA)
    const savedFileName = loadFromLocalStorage(STORAGE_KEYS.FILE_NAME)

    if (savedData) {
      setHabitData(savedData)
      recalculateStats(savedData)
      console.log("[v0] Loaded habit data from localStorage")
    }

    if (savedFileName) {
      setFileName(savedFileName)
    }
  }, [])

  const recalculateStats = useCallback((data: HabitData) => {
    const stats = calculateHabitStats(data)
    setHabitStats(stats)
  }, [])

  const processFile = useCallback(
    async (file: File, onConfigurationsLoad?: (data: any) => void): Promise<FileUploadResult> => {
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

        saveToLocalStorage(STORAGE_KEYS.HABIT_DATA, newHabitData)
        saveToLocalStorage(STORAGE_KEYS.FILE_NAME, file.name)

        if (onConfigurationsLoad && (data.categories || data.tags || data.habitMappings)) {
          onConfigurationsLoad({
            categories: data.categories,
            tags: data.tags,
            habitMappings: data.habitMappings,
          })
        }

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
      console.log("[v0] addCompletion called:", { habitName, date })
      setHabitData((prevData) => {
        console.log("[v0] addCompletion - prevData keys:", Object.keys(prevData).slice(0, 10))
        const newData = { ...prevData }
        if (!newData[date]) {
          newData[date] = []
          console.log("[v0] addCompletion - created new date entry:", date)
        }
        if (!newData[date].includes(habitName)) {
          newData[date] = [...newData[date], habitName]
          console.log("[v0] addCompletion - added habit to date:", { date, habitName, habits: newData[date] })
        } else {
          console.log("[v0] addCompletion - habit already exists for date:", { date, habitName })
        }
        recalculateStats(newData)
        saveToLocalStorage(STORAGE_KEYS.HABIT_DATA, newData)
        console.log("[v0] addCompletion - newData keys:", Object.keys(newData).slice(0, 10))
        console.log("[v0] addCompletion - saved to localStorage")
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
        saveToLocalStorage(STORAGE_KEYS.HABIT_DATA, newData)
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
        saveToLocalStorage(STORAGE_KEYS.HABIT_DATA, newData)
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

    // Clear localStorage
    localStorage.removeItem(STORAGE_KEYS.HABIT_DATA)
    localStorage.removeItem(STORAGE_KEYS.FILE_NAME)
  }, [])

  const addHabit = useCallback(
    (habitName: string, configuration: Partial<HabitCategoryMapping>) => {
      // Add a placeholder entry for the new habit (empty completion history)
      setHabitData((prevData) => {
        const newData = { ...prevData }
        // Don't add any completions initially - just ensure the habit exists in stats
        recalculateStats(newData)
        saveToLocalStorage(STORAGE_KEYS.HABIT_DATA, newData)
        return newData
      })

      // Force recalculation to include the new habit with 0 completions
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
    },
    [recalculateStats],
  )

  const removeHabit = useCallback(
    (habitName: string) => {
      // Remove all completions for this habit from the data
      setHabitData((prevData) => {
        const newData = { ...prevData }
        Object.keys(newData).forEach((date) => {
          newData[date] = newData[date].filter((name) => name !== habitName)
          if (newData[date].length === 0) {
            delete newData[date]
          }
        })
        recalculateStats(newData)
        saveToLocalStorage(STORAGE_KEYS.HABIT_DATA, newData)
        return newData
      })

      // Remove from stats
      setHabitStats((prevStats) => prevStats.filter((h) => h.habitName !== habitName))
    },
    [recalculateStats],
  )

  const editHabitName = useCallback(
    (oldName: string, newName: string) => {
      // Update all occurrences in habit data
      setHabitData((prevData) => {
        const newData = { ...prevData }
        Object.keys(newData).forEach((date) => {
          newData[date] = newData[date].map((name) => (name === oldName ? newName : name))
        })
        recalculateStats(newData)
        saveToLocalStorage(STORAGE_KEYS.HABIT_DATA, newData)
        return newData
      })

      // Update stats
      setHabitStats((prevStats) =>
        prevStats.map((habit) => (habit.habitName === oldName ? { ...habit, habitName: newName } : habit)),
      )
    },
    [recalculateStats],
  )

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
    addHabit, // Export new habit management functions
    removeHabit,
    editHabitName,
  }
}
