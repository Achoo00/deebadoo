import { parseISO, differenceInDays, differenceInWeeks, startOfMonth, endOfMonth, isWithinInterval } from "date-fns"
import type { HabitData, HabitStats } from "./types"

export function calculateHabitStats(habitData: HabitData): HabitStats[] {
  // Get all unique habits
  const allHabits = new Set<string>()
  Object.values(habitData).forEach((habits) => {
    habits.forEach((habit) => allHabits.add(habit))
  })

  // Get date range from the dataset
  const dates = Object.keys(habitData)
    .map((date) => parseISO(date))
    .sort((a, b) => a.getTime() - b.getTime())
  const earliestDate = dates[0]
  const latestDate = dates[dates.length - 1]

  // Calculate total weeks in the dataset
  const totalWeeks = Math.max(1, differenceInWeeks(latestDate, earliestDate) + 1)

  // Get current month boundaries based on the latest date in dataset
  const currentMonthStart = startOfMonth(latestDate)
  const currentMonthEnd = endOfMonth(latestDate)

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

    // Calculate days since last completion
    const daysSinceLastCompletion = lastCompletionDate
      ? differenceInDays(latestDate, lastCompletionDate)
      : differenceInDays(latestDate, earliestDate) + 1 // If never completed, use max possible days

    stats.push({
      habitName,
      totalCompletions,
      weeklyFrequency,
      daysSinceLastCompletion,
      completionsThisMonth,
    })
  })

  return stats
}
