"use client"

import { useState, useCallback } from "react"
import { format } from "date-fns"
import type { HabitData } from "@/lib/types"

export function useHabitCompletion(initialData: HabitData = {}) {
  const [habitData, setHabitData] = useState<HabitData>(initialData)

  const addCompletion = useCallback((habitName: string, date: string) => {
    setHabitData((prev) => {
      const newData = { ...prev }
      if (!newData[date]) {
        newData[date] = []
      }
      if (!newData[date].includes(habitName)) {
        newData[date] = [...newData[date], habitName]
      }
      return newData
    })
  }, [])

  const removeCompletion = useCallback((habitName: string, date: string) => {
    setHabitData((prev) => {
      const newData = { ...prev }
      if (newData[date]) {
        newData[date] = newData[date].filter((name) => name !== habitName)
        if (newData[date].length === 0) {
          delete newData[date]
        }
      }
      return newData
    })
  }, [])

  const bulkComplete = useCallback((habitNames: string[], date: string) => {
    setHabitData((prev) => {
      const newData = { ...prev }
      if (!newData[date]) {
        newData[date] = []
      }

      habitNames.forEach((habitName) => {
        if (!newData[date].includes(habitName)) {
          newData[date] = [...newData[date], habitName]
        }
      })

      return newData
    })
  }, [])

  const getCompletionsForDate = useCallback(
    (date: Date): string[] => {
      const dateStr = format(date, "yyyy-MM-dd")
      return habitData[dateStr] || []
    },
    [habitData],
  )

  const isHabitCompletedOnDate = useCallback(
    (habitName: string, date: Date): boolean => {
      const dateStr = format(date, "yyyy-MM-dd")
      return habitData[dateStr]?.includes(habitName) || false
    },
    [habitData],
  )

  return {
    habitData,
    addCompletion,
    removeCompletion,
    bulkComplete,
    getCompletionsForDate,
    isHabitCompletedOnDate,
    setHabitData,
  }
}
