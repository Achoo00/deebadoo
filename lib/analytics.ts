import { parseISO, format, startOfWeek, endOfWeek, eachDayOfInterval, getDay, startOfMonth, endOfMonth, startOfYear, endOfYear, eachDayOfInterval as eachDay } from "date-fns"
import type { HabitData, HabitStats, HabitCategoryMapping } from "./types"
import { calculateExpectedCompletions } from "./habit-analytics"

export interface DayOfWeekStats {
  dayName: string
  dayIndex: number
  completions: number
  habits: string[]
  productivity: number
}

export interface WeeklyTrend {
  weekStart: string
  weekEnd: string
  completions: number
  uniqueHabits: number
  averagePerDay: number
}

export interface HabitTrend {
  habitName: string
  weeklyData: Array<{
    week: string
    completions: number
    expected: number
    rate: number
  }>
  overallTrend: "improving" | "declining" | "stable"
  trendPercentage: number
}

export interface ProductivityInsights {
  bestDay: DayOfWeekStats
  worstDay: DayOfWeekStats
  mostConsistentHabit: string
  leastConsistentHabit: string
  averageHabitsPerDay: number
  totalActiveHabits: number
  completionRate: number
}

export function analyzeDayOfWeekProductivity(habitData: HabitData): DayOfWeekStats[] {
  const dayStats: DayOfWeekStats[] = [
    { dayName: "Sunday", dayIndex: 0, completions: 0, habits: [], productivity: 0 },
    { dayName: "Monday", dayIndex: 1, completions: 0, habits: [], productivity: 0 },
    { dayName: "Tuesday", dayIndex: 2, completions: 0, habits: [], productivity: 0 },
    { dayName: "Wednesday", dayIndex: 3, completions: 0, habits: [], productivity: 0 },
    { dayName: "Thursday", dayIndex: 4, completions: 0, habits: [], productivity: 0 },
    { dayName: "Friday", dayIndex: 5, completions: 0, habits: [], productivity: 0 },
    { dayName: "Saturday", dayIndex: 6, completions: 0, habits: [], productivity: 0 },
  ]

  const habitsByDay: { [key: number]: Set<string> } = {}

  Object.entries(habitData).forEach(([dateStr, habits]) => {
    const date = parseISO(dateStr)
    const dayIndex = getDay(date)

    dayStats[dayIndex].completions += habits.length

    if (!habitsByDay[dayIndex]) {
      habitsByDay[dayIndex] = new Set()
    }
    habits.forEach((habit) => habitsByDay[dayIndex].add(habit))
  })

  // Calculate productivity scores and unique habits
  const maxCompletions = Math.max(...dayStats.map((d) => d.completions))

  dayStats.forEach((day, index) => {
    day.habits = Array.from(habitsByDay[index] || [])
    day.productivity = maxCompletions > 0 ? (day.completions / maxCompletions) * 100 : 0
  })

  return dayStats
}

export function calculateWeeklyTrends(habitData: HabitData): WeeklyTrend[] {
  const dates = Object.keys(habitData)
    .map((date) => parseISO(date))
    .sort((a, b) => a.getTime() - b.getTime())

  if (dates.length === 0) return []

  const firstDate = dates[0]
  const lastDate = dates[dates.length - 1]
  const weeks: WeeklyTrend[] = []

  let currentWeekStart = startOfWeek(firstDate)

  while (currentWeekStart <= lastDate) {
    const weekEnd = endOfWeek(currentWeekStart)
    const weekDays = eachDayOfInterval({ start: currentWeekStart, end: weekEnd })

    let completions = 0
    const uniqueHabits = new Set<string>()

    weekDays.forEach((day) => {
      const dateStr = format(day, "yyyy-MM-dd")
      if (habitData[dateStr]) {
        completions += habitData[dateStr].length
        habitData[dateStr].forEach((habit) => uniqueHabits.add(habit))
      }
    })

    weeks.push({
      weekStart: format(currentWeekStart, "MMM dd"),
      weekEnd: format(weekEnd, "MMM dd"),
      completions,
      uniqueHabits: uniqueHabits.size,
      averagePerDay: completions / 7,
    })

    currentWeekStart = new Date(currentWeekStart.getTime() + 7 * 24 * 60 * 60 * 1000)
  }

  return weeks
}

export function analyzeHabitTrends(habitData: HabitData, habitStats: HabitStats[]): HabitTrend[] {
  const weeklyTrends = calculateWeeklyTrends(habitData)

  return habitStats.map((habit) => {
    const weeklyData = weeklyTrends.map((week) => {
      // Count completions for this habit in this week
      let completions = 0
      const weekStart = parseISO(`2025-01-01`) // Simplified - would need proper week parsing
      const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000)

      Object.entries(habitData).forEach(([dateStr, habits]) => {
        const date = parseISO(dateStr)
        if (date >= weekStart && date <= weekEnd && habits.includes(habit.habitName)) {
          completions++
        }
      })

      const expected = Math.round(habit.weeklyFrequency) // Expected completions per week
      const rate = expected > 0 ? (completions / expected) * 100 : 0

      return {
        week: week.weekStart,
        completions,
        expected,
        rate,
      }
    })

    // Calculate trend
    const recentWeeks = weeklyData.slice(-4) // Last 4 weeks
    const earlierWeeks = weeklyData.slice(-8, -4) // 4 weeks before that

    const recentAvg = recentWeeks.reduce((sum, w) => sum + w.rate, 0) / Math.max(recentWeeks.length, 1)
    const earlierAvg = earlierWeeks.reduce((sum, w) => sum + w.rate, 0) / Math.max(earlierWeeks.length, 1)

    const trendPercentage = earlierAvg > 0 ? ((recentAvg - earlierAvg) / earlierAvg) * 100 : 0
    let overallTrend: "improving" | "declining" | "stable" = "stable"

    if (Math.abs(trendPercentage) > 10) {
      overallTrend = trendPercentage > 0 ? "improving" : "declining"
    }

    return {
      habitName: habit.habitName,
      weeklyData,
      overallTrend,
      trendPercentage,
    }
  })
}

export function generateProductivityInsights(
  habitData: HabitData,
  habitStats: HabitStats[],
  dayStats: DayOfWeekStats[],
): ProductivityInsights {
  // Default return value for when no data is available
  const defaultReturn: ProductivityInsights = {
    bestDay: { dayName: 'Monday', dayIndex: 0, completions: 0, habits: [], productivity: 0 },
    worstDay: { dayName: 'Sunday', dayIndex: 6, completions: 0, habits: [], productivity: 0 },
    mostConsistentHabit: '',
    leastConsistentHabit: '',
    averageHabitsPerDay: 0,
    totalActiveHabits: 0,
    completionRate: 0
  };

  // Debug logging
  console.log('[generateProductivityInsights] Input data:', {
    habitDataKeys: Object.keys(habitData || {}).length,
    habitStatsLength: habitStats?.length || 0,
    dayStatsLength: dayStats?.length || 0,
    hasHabitData: !!habitData,
    hasHabitStats: !!habitStats
  });

  // If no data is available, return defaults
  if (!habitData || !habitStats || !dayStats || 
      Object.keys(habitData).length === 0 || 
      habitStats.length === 0 || 
      dayStats.length === 0) {
    console.log('[generateProductivityInsights] Insufficient data, returning defaults');
    return defaultReturn;
  }

  // Ensure we have valid day stats
  const validDayStats = dayStats.filter(day => day !== undefined && day !== null);
  if (validDayStats.length === 0) {
    console.log('[generateProductivityInsights] No valid day stats available');
    return defaultReturn;
  }

  const bestDay = dayStats.reduce((best, day) => (day.productivity > best.productivity ? day : best), dayStats[0])
  const worstDay = dayStats.reduce((worst, day) => (day.productivity < worst.productivity ? day : worst), dayStats[0])

  // Calculate consistency scores
  const habitConsistency = habitStats.map((habit) => {
    const dates = Object.keys(habitData).filter((date) => habitData[date].includes(habit.habitName))
    const totalDays = Object.keys(habitData).length
    const consistency = totalDays > 0 ? dates.length / totalDays : 0

    return { habitName: habit.habitName, consistency }
  })

  const mostConsistent = habitConsistency.reduce((best, habit) => (habit.consistency > best.consistency ? habit : best))
  const leastConsistent = habitConsistency.reduce((worst, habit) =>
    habit.consistency < worst.consistency ? habit : worst,
  )

  const totalCompletions = Object.values(habitData).reduce((sum, habits) => sum + habits.length, 0)
  const totalDays = Object.keys(habitData).length
  const averageHabitsPerDay = totalDays > 0 ? totalCompletions / totalDays : 0

  const totalActiveHabits = new Set(Object.values(habitData).flat()).size
  const expectedCompletions = habitStats.reduce((sum, habit) => sum + habit.totalCompletions, 0)
  const completionRate = expectedCompletions > 0 ? (totalCompletions / expectedCompletions) * 100 : 0

  return {
    bestDay,
    worstDay,
    mostConsistentHabit: mostConsistent.habitName,
    leastConsistentHabit: leastConsistent.habitName,
    averageHabitsPerDay,
    totalActiveHabits,
    completionRate,
  }
}

export type PerformancePeriod = "week" | "month" | "year"

export function calculateExpectedVsActual(
  habitStats: HabitStats[],
  period: PerformancePeriod = "month",
  habitData?: HabitData,
  habitMappings?: HabitCategoryMapping[]
): Array<{
  habitName: string
  expected: number
  actual: number
  rate: number
  status: "ahead" | "behind" | "on-track"
}> {
  const now = new Date()
  let rangeStart: Date
  let rangeEnd: Date
  let daysInPeriod: number

  if (period === "week") {
    rangeStart = startOfWeek(now)
    rangeEnd = endOfWeek(now)
    daysInPeriod = 7
  } else if (period === "month") {
    rangeStart = startOfMonth(now)
    rangeEnd = endOfMonth(now)
    daysInPeriod = rangeEnd.getDate()
  } else {
    rangeStart = startOfYear(now)
    rangeEnd = endOfYear(now)
    daysInPeriod = 365
  }

  return habitStats.map((habit) => {
    // Calculate actual completions in the date range
    let actual = 0
    if (habitData) {
      Object.entries(habitData).forEach(([dateStr, habits]) => {
        const date = parseISO(dateStr)
        if (date >= rangeStart && date <= rangeEnd && habits.includes(habit.habitName)) {
          actual++
        }
      })
    } else {
      // Fallback
      actual = period === "week"
        ? Math.round(habit.weeklyFrequency)
        : period === "month"
          ? habit.completionsThisMonth
          : habit.totalCompletions
    }

    // Calculate expected from mapping frequency, or fallback
    const mapping = habitMappings?.find((m) => m.habitName === habit.habitName)
    let expected: number
    if (mapping?.frequency) {
      expected = calculateExpectedCompletions(mapping.frequency, daysInPeriod)
    } else {
      // Fallback: use weeklyFrequency scaled to period
      expected = period === "week"
        ? Math.round(habit.weeklyFrequency)
        : period === "month"
          ? Math.round(habit.weeklyFrequency * 4.33)
          : Math.round(habit.weeklyFrequency * 52)
    }

    const rate = expected > 0 ? (actual / expected) * 100 : 0
    let status: "ahead" | "behind" | "on-track" = "on-track"
    if (rate > 110) status = "ahead"
    else if (rate < 90) status = "behind"

    return { habitName: habit.habitName, expected, actual, rate, status }
  })
}
