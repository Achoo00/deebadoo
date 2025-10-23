import { format, startOfWeek, endOfWeek, addDays, isSameWeek, isSameDay, subWeeks, addWeeks } from "date-fns"

export interface WeekRange {
  start: Date
  end: Date
}

export interface DayInfo {
  date: Date
  dateString: string
  isToday: boolean
  isCurrentWeek: boolean
}

/**
 * Get the start and end dates for a given week (Sunday to Saturday)
 */
export function getWeekRange(date: Date): WeekRange {
  const start = startOfWeek(date, { weekStartsOn: 0 }) // Sunday
  const end = endOfWeek(date, { weekStartsOn: 0 }) // Saturday
  return { start, end }
}

/**
 * Get an array of dates for the given week
 */
export function getDaysInWeek(weekStart: Date): DayInfo[] {
  const days: DayInfo[] = []
  const today = new Date()

  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i)
    days.push({
      date,
      dateString: format(date, "yyyy-MM-dd"),
      isToday: isSameDay(date, today),
      isCurrentWeek: isSameWeek(date, today),
    })
  }

  return days
}

/**
 * Check if two dates are in the same week
 */
export function isSameWeekCustom(date1: Date, date2: Date): boolean {
  return isSameWeek(date1, date2, { weekStartsOn: 0 })
}

/**
 * Format week range for display
 */
export function formatWeekRange(weekStart: Date): string {
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 0 })
  return `${format(weekStart, "MMM d")} - ${format(weekEnd, "MMM d, yyyy")}`
}

/**
 * Get previous week
 */
export function getPreviousWeek(currentWeek: Date): Date {
  return subWeeks(currentWeek, 1)
}

/**
 * Get next week
 */
export function getNextWeek(currentWeek: Date): Date {
  return addWeeks(currentWeek, 1)
}

/**
 * Get current week start
 */
export function getCurrentWeekStart(): Date {
  return startOfWeek(new Date(), { weekStartsOn: 0 })
}

/**
 * Get week number of the year
 */
export function getWeekNumber(date: Date): number {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
  const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
}
