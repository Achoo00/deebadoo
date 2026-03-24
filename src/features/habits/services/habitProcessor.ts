import { differenceInDays, format, isToday, parseISO, startOfDay, isAfter, isBefore, isSameDay, startOfMonth, endOfMonth, eachDayOfInterval } from 'date-fns'
import type { HabitData, HabitStats } from "@/src/types"

interface InternalHabitStats extends Omit<HabitStats, 'lastCompleted'> {
  lastCompleted: Date | null
  firstCompleted: Date | null
  completionDates: Set<string>
}

/**
 * Processes and transforms habit data
 */
export const habitProcessor = {
  /**
   * Calculate statistics for habits
   */
  calculateStats(habitData: HabitData, habitMappings?: { habitName: string }[]): HabitStats[] {
    const statsMap = new Map<string, InternalHabitStats>()
    const today = startOfDay(new Date())
    
    // Initialize stats for all habits from mappings first
    if (habitMappings) {
      habitMappings.forEach(mapping => {
        statsMap.set(mapping.habitName, {
          habitName: mapping.habitName,
          totalCompletions: 0,
          weeklyFrequency: 0,
          daysSinceLastCompletion: 0,
          completionsThisMonth: 0,
          currentStreak: 0,
          longestStreak: 0,
          completionRate: 0,
          lastCompleted: null,
          firstCompleted: null,
          completionDates: new Set()
        })
      })
    }
    
    // Process each date's habits
    Object.entries(habitData).forEach(([dateStr, habits]) => {
      const date = startOfDay(new Date(dateStr))
      if (isNaN(date.getTime())) return // Skip invalid dates
      
      habits.forEach(habitName => {
        if (!statsMap.has(habitName)) {
          statsMap.set(habitName, {
            habitName,
            totalCompletions: 0,
            weeklyFrequency: 0,
            daysSinceLastCompletion: 0,
            completionsThisMonth: 0,
            currentStreak: 0,
            longestStreak: 0,
            completionRate: 0,
            lastCompleted: null,
            firstCompleted: null,
            completionDates: new Set()
          })
        }
        
        const stat = statsMap.get(habitName)!
        stat.totalCompletions++
        stat.completionDates.add(dateStr)
        
        // Update first and last completed dates
        if (!stat.firstCompleted || isBefore(date, stat.firstCompleted)) {
          stat.firstCompleted = date
        }
        
        if (!stat.lastCompleted || isAfter(date, stat.lastCompleted)) {
          stat.lastCompleted = date
        }
      })
    })
    
    // Calculate additional stats for each habit
    const stats = Array.from(statsMap.values())
    
    stats.forEach(stat => {
      if (!stat.lastCompleted || !stat.firstCompleted) return
      
      // Calculate days since last completion
      stat.daysSinceLastCompletion = differenceInDays(today, stat.lastCompleted)
      
      // Calculate current streak (simplified - can be enhanced)
      stat.currentStreak = stat.daysSinceLastCompletion === 0 ? 1 : 0
      stat.longestStreak = Math.max(stat.longestStreak, stat.currentStreak)
      
      // Calculate completion rate (percentage of days since first completion)
      const totalDays = differenceInDays(today, stat.firstCompleted) + 1 // +1 to include both start and end days
      stat.completionRate = Math.round((stat.totalCompletions / Math.max(1, totalDays)) * 100)
      
      // Calculate completions this month
      const startOfCurrentMonth = startOfDay(new Date(today.getFullYear(), today.getMonth(), 1))
      stat.completionsThisMonth = Array.from(stat.completionDates).filter(dateStr => {
        const date = startOfDay(new Date(dateStr))
        return date >= startOfCurrentMonth
      }).length
      
      // Calculate weekly frequency (completions per week on average)
      const weeksTracked = Math.max(1, differenceInDays(today, stat.firstCompleted) / 7)
      stat.weeklyFrequency = Number((stat.totalCompletions / weeksTracked).toFixed(1))
    })
    
    // Convert to the expected return type
    return stats.map(stat => ({
      ...stat,
      lastCompleted: stat.lastCompleted?.toISOString().split('T')[0] || null,
      firstCompleted: undefined,
      completionDates: undefined
    } as unknown as HabitStats))
  },
  
  /**
   * Filter habits by date range
   */
  filterByDateRange(habitData: HabitData, startDate: Date, endDate: Date): HabitData {
    const filtered: HabitData = {}
    
    Object.entries(habitData).forEach(([date, habits]) => {
      const dateObj = new Date(date)
      if (dateObj >= startDate && dateObj <= endDate) {
        filtered[date] = [...habits]
      }
    })
    
    return filtered
  },
  
  /**
   * Format date for display
   */
  formatDate(date: Date | string, formatStr: string = 'MMM d, yyyy'): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date
    return format(dateObj, formatStr)
  },
  
  /**
   * Check if a habit was completed on a specific date
   */
  isHabitCompleted(habitName: string, date: Date, habitData: HabitData): boolean {
    const dateStr = format(date, 'yyyy-MM-dd')
    return habitData[dateStr]?.includes(habitName) ?? false
  }
}
