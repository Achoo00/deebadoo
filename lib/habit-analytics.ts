import { parseISO, differenceInDays, differenceInWeeks, startOfMonth, endOfMonth, isWithinInterval, format, isValid } from "date-fns"
import type { HabitData, HabitStats, HabitFrequency } from "./types"

export function calculateHabitStats(habitData: HabitData): HabitStats[] {
  console.group('[calculateHabitStats] Starting calculation')
  try {
    if (!habitData || typeof habitData !== 'object') {
      console.error('Invalid habitData:', habitData)
      console.groupEnd()
      return [];
    }

    console.log('Raw habitData keys:', Object.keys(habitData))
    
    // Get all unique habits
    const allHabits = new Set<string>()
    Object.entries(habitData).forEach(([date, habits]) => {
      console.log(`Processing date: ${date}, habits:`, habits)
      if (Array.isArray(habits)) {
        habits.forEach((habit) => {
          if (typeof habit === 'string' && habit.trim()) {
            allHabits.add(habit.trim())
          } else {
            console.warn(`Skipping invalid habit entry for date ${date}:`, habit)
          }
        })
      } else {
        console.warn(`Expected array of habits for date ${date}, got:`, typeof habits)
      }
    })
    
    console.log('Found unique habits:', Array.from(allHabits))

  // Get date range from the dataset
  const dates = Object.keys(habitData)
    .map((date) => {
      try {
        const parsed = parseISO(date)
        if (!isValid(parsed)) {
          console.warn('Invalid date format (not a valid date):', date)
          return null
        }
        return parsed
      } catch (e) {
        console.warn('Error parsing date string in habit data:', date, 'Error:', e)
        return null
      }
    })
    .filter((date): date is Date => date !== null)
    .sort((a, b) => a.getTime() - b.getTime())
  if (dates.length === 0) {
    console.warn('No valid dates found in habit data. Raw keys:', Object.keys(habitData))
    console.groupEnd()
    return []
  }

  const earliestDate = dates[0]
  const latestDate = dates[dates.length - 1] || earliestDate

  const currentDate = new Date()

  // Calculate total weeks in the dataset
  const totalWeeks = Math.max(1, differenceInWeeks(latestDate, earliestDate) + 1)

  const currentMonthStart = startOfMonth(currentDate)
  const currentMonthEnd = endOfMonth(currentDate)

  const stats: HabitStats[] = []

  allHabits.forEach((habitName) => {
    let totalCompletions = 0
    let completionsThisMonth = 0
    let lastCompletionDate: Date | null = null

    // Count completions for this habit
    Object.entries(habitData).forEach(([dateStr, habits]) => {
      if (habits.includes(habitName)) {
        const date = parseISO(dateStr)
        totalCompletions++

        // Track the most recent completion
        if (!lastCompletionDate || date > lastCompletionDate) {
          lastCompletionDate = date
        }

        // Count completions in current month
        if (isWithinInterval(date, { start: currentMonthStart, end: currentMonthEnd })) {
          completionsThisMonth++
        }
      }
    })

    // Calculate weekly frequency
    const weeklyFrequency = totalCompletions / totalWeeks

    const daysSinceLastCompletion = lastCompletionDate
      ? differenceInDays(currentDate, lastCompletionDate)
      : differenceInDays(currentDate, earliestDate) + 1 // If never completed, use max possible days

    // Calculate streaks and completion rate
    let currentStreak = 0
    let longestStreak = 0
    let currentStreakCounter = 0
    let totalPossibleDays = 0
    let completedDays = 0

    // Calculate streaks by checking consecutive days
    const allDates = Object.keys(habitData)
      .map(dateStr => ({
        date: dateStr,
        dateObj: parseISO(dateStr)
      }))
      .sort((a, b) => a.dateObj.getTime() - b.dateObj.getTime())

    let previousDay: Date | null = null
    for (let i = allDates.length - 1; i >= 0; i--) {
      const { date, dateObj: currentDate } = allDates[i]
      const habitsOnDate = habitData[date] || []
      const isCompleted = habitsOnDate.includes(habitName)
      
      if (isCompleted) {
        completedDays++
        currentStreakCounter++
        longestStreak = Math.max(longestStreak, currentStreakCounter)
      } else if (previousDay) {
        // Check if dates are consecutive
        const dayDiff = Math.abs(differenceInDays(previousDay, currentDate))
        if (dayDiff > 1) {
          // Not consecutive, reset streak
          currentStreakCounter = 0
        }
      }
      
      previousDay = currentDate
    }
    
    currentStreak = currentStreakCounter
    
    // Calculate completion rate (percentage of days with at least one completion)
    const uniqueDates = new Set(Object.keys(habitData))
    totalPossibleDays = uniqueDates.size
    const completionRate = totalPossibleDays > 0 
      ? Math.round((completedDays / totalPossibleDays) * 100) 
      : 0

    stats.push({
      habitName,
      totalCompletions,
      weeklyFrequency,
      daysSinceLastCompletion,
      completionsThisMonth,
      currentStreak,
      longestStreak,
      completionRate,
      lastCompleted: lastCompletionDate ? format(lastCompletionDate, 'yyyy-MM-dd') : undefined
    })
  })

    console.log('Processed stats for habits:', {
      totalHabits: allHabits.size,
      totalDates: dates.length,
      dateRange: { from: earliestDate.toISOString(), to: latestDate.toISOString() },
      statsCount: stats.length,
      sampleStats: stats.slice(0, 2)
    })
    
    return stats
  } catch (error) {
    console.error('Error in calculateHabitStats:', error, {
      habitDataSample: habitData ? Object.entries(habitData).slice(0, 2) : 'No data'
    })
    return []
  }
}

export function calculateExpectedCompletions(frequency: HabitFrequency | undefined, daysInPeriod: number): number {
  if (!frequency) return 0;
  
  const { period, target } = frequency;
  
  if (period === 'daily') {
    return daysInPeriod * target;
  } else if (period === 'weekly') {
    return Math.round((daysInPeriod / 7) * target);
  } else if (period === 'monthly') {
    return target;
  }
  
  return 0;
}
