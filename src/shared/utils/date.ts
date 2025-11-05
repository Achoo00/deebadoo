// Date utility functions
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

export function formatDateKey(date: Date): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${year}-${month}-${day}`
}

export function getTodayDateKey(): string {
  return formatDateKey(new Date())
}

export function parseDate(dateStr: string): Date {
  return new Date(dateStr)
}

export function isValidDate(date: Date): boolean {
  return date instanceof Date && !isNaN(date.getTime())
}

export function getWeekRange(date: Date): WeekRange {
  const start = startOfWeek(date, { weekStartsOn: 0 })
  const end = endOfWeek(date, { weekStartsOn: 0 })
  return { start, end }
}

export function getDaysInWeek(weekStart: Date): DayInfo[] {
  const days: DayInfo[] = []
  const today = new Date()

  for (let i = 0; i < 7; i++) {
    const date = addDays(weekStart, i)
    days.push({
      date,
      dateString: formatDateKey(date),
      isToday: isSameDay(date, today),
      isCurrentWeek: isSameWeek(date, today, { weekStartsOn: 0 }),
    })
  }

  return days
}

export function formatWeekRange(weekStart: Date): string {
  const weekEnd = endOfWeek(weekStart, { weekStartsOn: 0 })
  return `${format(weekStart, "MMM d")} - ${format(weekEnd, "MMM d, yyyy")}`
}

export function getPreviousWeek(currentWeek: Date): Date {
  return subWeeks(currentWeek, 1)
}

export function getNextWeek(currentWeek: Date): Date {
  return addWeeks(currentWeek, 1)
}

export function getCurrentWeekStart(): Date {
  return startOfWeek(new Date(), { weekStartsOn: 0 })
}

export function getWeekNumber(date: Date): number {
  const firstDayOfYear = new Date(date.getFullYear(), 0, 1)
  const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000
  return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7)
}
