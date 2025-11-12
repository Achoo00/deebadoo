// hooks/use-habit-completion.ts
"use client"

import { useState, useCallback } from "react"
import { format } from "date-fns"
import type { HabitData } from "@/lib/types"

export function useHabitCompletion(initialData: HabitData = {}) {
  const [habitData, setHabitData] = useState<HabitData>(initialData)
  const [isUpdating, setIsUpdating] = useState<Record<string, boolean>>({})

  const toggleCompletion = useCallback(async (habitName: string, date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd")
    const isCompleted = habitData[dateStr]?.includes(habitName)
    const updateKey = `${habitName}-${dateStr}`
    
    // Optimistic update
    setHabitData(prev => {
      const newData = { ...prev }
      if (!newData[dateStr]) {
        newData[dateStr] = []
      }
      
      if (isCompleted) {
        newData[dateStr] = newData[dateStr].filter(name => name !== habitName)
        if (newData[dateStr].length === 0) {
          delete newData[dateStr]
        }
      } else {
        newData[dateStr] = [...newData[dateStr], habitName]
      }
      return newData
    })

    setIsUpdating(prev => ({ ...prev, [updateKey]: true }))

    try {
      const response = await fetch('/api/habits/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ habitName, date: dateStr, completed: !isCompleted }),
      })

      if (!response.ok) throw new Error('Failed to update habit')
      
    } catch (error) {
      // Revert on error
      setHabitData(prev => {
        const newData = { ...prev }
        if (isCompleted) {
          newData[dateStr] = [...(newData[dateStr] || []), habitName]
        } else {
          newData[dateStr] = (newData[dateStr] || []).filter(name => name !== habitName)
          if (newData[dateStr].length === 0) {
            delete newData[dateStr]
          }
        }
        return newData
      })
      throw error
    } finally {
      setIsUpdating(prev => {
        const newState = { ...prev }
        delete newState[updateKey]
        return newState
      })
    }
  }, [habitData])

  const isHabitCompletedOnDate = useCallback((habitName: string, date: Date): boolean => {
    const dateStr = format(date, "yyyy-MM-dd")
    return habitData[dateStr]?.includes(habitName) || false
  }, [habitData])

  const isUpdatingHabit = useCallback((habitName: string, date: Date): boolean => {
    const dateStr = format(date, "yyyy-MM-dd")
    return !!isUpdating[`${habitName}-${dateStr}`]
  }, [isUpdating])

  return {
    habitData,
    toggleCompletion,
    isHabitCompletedOnDate,
    isUpdatingHabit,
    setHabitData
  }
}