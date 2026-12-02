import { addDays, diffDays, periodRange, prevPeriod, type PeriodRange } from './dates'
import { completionDates, expectedForRange } from './engine'
import type { CompletionData, Habit } from './types'

export type AnalyticsPeriod = 'week' | 'month'

export interface HabitPeriodMetrics {
  habit: Habit
  completedDates: string[]
  completed: number
  goal: number
  progressRate: number | null
  averageRate: number | null
  forecastRate: number | null
}

export interface PeriodTrendPoint {
  range: PeriodRange
  rate: number | null
  isCurrent: boolean
}

export interface PeriodAnalytics {
  range: PeriodRange
  asOfDate: string
  trend: PeriodTrendPoint[]
  rows: HabitPeriodMetrics[]
  completed: number
  goal: number
  currentRate: number | null
  averageRate: number | null
  forecastRate: number | null
  difference: number | null
  historyCount: number
}

function measurePeriod(
  habit: Habit,
  completions: CompletionData,
  range: PeriodRange,
  asOfDate: string,
  homeTimezone: string,
) {
  const end = asOfDate < range.end ? asOfDate : range.end
  const dates = completionDates(habit, completions)
  const completedDates = dates.filter((date) => date >= range.start && date <= end)
  return {
    completedDates,
    completed: completedDates.length,
    goal: expectedForRange(habit, range.start, range.end, homeTimezone),
    expectedToDate: expectedForRange(habit, range.start, end, homeTimezone),
  }
}

export function analyticsForPeriod(
  habits: Habit[],
  completions: CompletionData,
  period: AnalyticsPeriod,
  asOfDate: string,
  homeTimezone: string,
): PeriodAnalytics {
  const currentRange = periodRange(period, asOfDate)
  const elapsedDays = diffDays(asOfDate, currentRange.start)
  const current = habits.map((habit) => ({
    habit,
    ...measurePeriod(habit, completions, currentRange, asOfDate, homeTimezone),
  }))

  const historyRates: number[] = []
  const historyTrend: PeriodTrendPoint[] = []
  const historyCount = period === 'week' ? 8 : 6
  let historyRange = prevPeriod(period, currentRange)

  for (let i = 0; i < historyCount; i++) {
    const cutoff = addDays(historyRange.start, Math.min(elapsedDays, diffDays(historyRange.end, historyRange.start)))
    let completed = 0
    let goal = 0

    for (const habit of habits) {
      const measurement = measurePeriod(habit, completions, historyRange, cutoff, homeTimezone)
      completed += measurement.completed
      goal += measurement.goal
    }

    const rate = goal > 0 ? completed / goal : null
    if (rate !== null) historyRates.push(rate)
    historyTrend.push({ range: historyRange, rate, isCurrent: false })
    historyRange = prevPeriod(period, historyRange)
  }

  const totalCompleted = current.reduce((sum, row) => sum + row.completed, 0)
  const totalGoal = current.reduce((sum, row) => sum + row.goal, 0)
  const currentRate = totalGoal > 0 ? totalCompleted / totalGoal : null
  const averageRate = historyRates.length
    ? historyRates.reduce((sum, rate) => sum + rate, 0) / historyRates.length
    : null
  const forecastRows = current.filter((row) => row.goal > 0 && row.expectedToDate > 0)
  const forecastGoal = forecastRows.reduce((sum, row) => sum + row.goal, 0)
  const forecastRate = forecastGoal > 0
    ? forecastRows.reduce(
      (sum, row) => sum + Math.min(1, row.completed / row.expectedToDate) * row.goal,
      0,
    ) / forecastGoal
    : null
  const trend = [
    ...historyTrend.reverse(),
    { range: currentRange, rate: currentRate, isCurrent: true },
  ]

  const rows: HabitPeriodMetrics[] = current
    .filter((row) => row.goal > 0 || row.completed > 0)
    .map((row) => {
      const pastRates: number[] = []
      let range = prevPeriod(period, currentRange)

      for (let i = 0; i < historyCount; i++) {
        const cutoff = addDays(range.start, Math.min(elapsedDays, diffDays(range.end, range.start)))
        const measurement = measurePeriod(row.habit, completions, range, cutoff, homeTimezone)
        if (measurement.goal > 0) pastRates.push(measurement.completed / measurement.goal)
        range = prevPeriod(period, range)
      }

      return {
        habit: row.habit,
        completedDates: row.completedDates,
        completed: row.completed,
        goal: row.goal,
        progressRate: row.goal > 0 ? row.completed / row.goal : null,
        averageRate: pastRates.length
          ? pastRates.reduce((sum, rate) => sum + rate, 0) / pastRates.length
          : null,
        forecastRate: row.goal > 0 && row.expectedToDate > 0
          ? Math.min(1, row.completed / row.expectedToDate)
          : null,
      }
    })
    .sort((a, b) => b.completed - a.completed || a.habit.name.localeCompare(b.habit.name))

  return {
    range: currentRange,
    asOfDate: asOfDate < currentRange.end ? asOfDate : currentRange.end,
    trend,
    rows,
    completed: totalCompleted,
    goal: totalGoal,
    currentRate,
    averageRate,
    forecastRate,
    difference: currentRate !== null && averageRate !== null ? currentRate - averageRate : null,
    historyCount: historyRates.length,
  }
}
