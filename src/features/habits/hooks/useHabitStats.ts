import { useMemo } from 'react'
import { habitProcessor } from '../services/habitProcessor'
import type { HabitData, HabitStats } from "@/src/types"

interface UseHabitStatsProps {
  habitData: HabitData
  habitMappings?: { habitName: string }[]
  dateRange?: {
    start: Date
    end: Date
  }
}

/**
 * Hook for managing and calculating habit statistics
 */
export function useHabitStats({ habitData, habitMappings, dateRange }: UseHabitStatsProps) {
  // Calculate all stats
  const allStats = useMemo(() => {
    return habitProcessor.calculateStats(habitData, habitMappings)
  }, [habitData, habitMappings])

  // Filter stats by date range if provided
  const filteredStats = useMemo(() => {
    if (!dateRange) return allStats
    
    const filteredData = habitProcessor.filterByDateRange(
      habitData,
      dateRange.start,
      dateRange.end
    )
    
    return habitProcessor.calculateStats(filteredData, habitMappings)
  }, [allStats, dateRange, habitData, habitMappings])

  // Get stats for a specific habit
  const getHabitStats = useMemo(() => {
    return (habitName: string): HabitStats | undefined => {
      return filteredStats.find(stat => stat.habitName === habitName)
    }
  }, [filteredStats])

  // Get completion rate for a habit
  const getCompletionRate = useMemo(() => {
    return (habitName: string): number => {
      const stats = getHabitStats(habitName)
      return stats?.completionRate ?? 0
    }
  }, [getHabitStats])

  // Get current streak for a habit
  const getCurrentStreak = useMemo(() => {
    return (habitName: string): number => {
      const stats = getHabitStats(habitName)
      return stats?.currentStreak ?? 0
    }
  }, [getHabitStats])

  // Get total completions for a habit
  const getTotalCompletions = useMemo(() => {
    return (habitName: string): number => {
      const stats = getHabitStats(habitName)
      return stats?.totalCompletions ?? 0
    }
  }, [getHabitStats])

  // Get last completed date for a habit
  const getLastCompleted = useMemo(() => {
    return (habitName: string): Date | null => {
      const stats = getHabitStats(habitName)
      return stats?.lastCompleted ? new Date(stats.lastCompleted) : null
    }
  }, [getHabitStats])

  return {
    // Full stats
    allStats,
    filteredStats,
    
    // Helper methods
    getHabitStats,
    getCompletionRate,
    getCurrentStreak,
    getTotalCompletions,
    getLastCompleted,
    
    // Aggregates
    totalHabits: allStats.length,
    totalCompletions: allStats.reduce((sum, stat) => sum + stat.totalCompletions, 0),
    averageCompletionRate: allStats.length > 0 
      ? allStats.reduce((sum, stat) => sum + (stat.completionRate || 0), 0) / allStats.length
      : 0
  }
}
