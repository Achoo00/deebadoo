import { useState } from "react"
import {
  format as dateFnsFormat,
  parseISO,
  isToday,
  isYesterday,
  differenceInDays,
  startOfMonth,
  startOfWeek,
  isValid,
} from "date-fns"
import { formatDateKey } from "@/lib/date-utils"
import type { HabitStats, HabitData, HabitCategoryMapping } from "@/lib/types"

// Safe date formatting utility
const format = (date: Date, formatStr: string): string => {
  if (!date || !isValid(date)) {
    console.error("Invalid date provided to format:", date)
    return "Invalid date"
  }
  try {
    return dateFnsFormat(date, formatStr)
  } catch (error) {
    console.error("Error formatting date:", error)
    return "Invalid date"
  }
}

interface UseHabitCompletionProps {
  habitStats: HabitStats[]
  habitMappings: HabitCategoryMapping[]
  habitData: HabitData
  onAddCompletion: (habitName: string, date: string) => void
  onRemoveCompletion: (habitName: string, date: string) => void
  onBulkComplete: (habitNames: string[], date: string) => void
}

export function useHabitCompletion({
  habitStats,
  habitMappings,
  habitData,
  onAddCompletion,
  onRemoveCompletion,
  onBulkComplete,
}: UseHabitCompletionProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [activeButton, setActiveButton] = useState("today")
  const [showCalendar, setShowCalendar] = useState(false)
  const [showBulkComplete, setShowBulkComplete] = useState(false)
  const [selectedHabits, setSelectedHabits] = useState<string[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const [confirmAction, setConfirmAction] = useState<{
    type: "add" | "remove"
    habitName: string
    date: string
  } | null>(null)
  const [isBulkProcessing, setIsBulkProcessing] = useState(false)
  const [bulkProgress, setBulkProgress] = useState(0)
  const [showUncompletedOnly, setShowUncompletedOnly] = useState(false)

  // Ensure habitMappings is always an array
  const safeHabitMappings = Array.isArray(habitMappings) ? habitMappings : []

  // Get all unique habits from habitData
  const allHabits = new Set<string>()
  Object.values(habitData).forEach((habits) => {
    if (Array.isArray(habits)) {
      habits.forEach((habit) => {
        if (typeof habit === "string" && habit.trim()) {
          allHabits.add(habit.trim())
        }
      })
    }
  })

  // Merge habits from habitData with habitStats
  const safeHabitStats = Array.from(allHabits).map((habitName) => {
    const existingStat = habitStats.find((stat) => stat && stat.habitName === habitName)
    if (existingStat) {
      return existingStat
    }

    // Create a new stat entry for habits that don't have one
    const completionCount = Object.entries(habitData).reduce((count, [date, habits]) => {
      if (Array.isArray(habits) && habits.includes(habitName)) {
        return count + 1
      }
      return count
    }, 0)

    return {
      habitName,
      totalCompletions: completionCount,
      weeklyFrequency: 0,
      daysSinceLastCompletion: 0,
      completionsThisMonth: 0,
      currentStreak: 0,
      longestStreak: 0,
      completionRate: 0,
    }
  })

  const getHabitMapping = (habitName: string): HabitCategoryMapping => {
    const mapping = safeHabitMappings.find((m) => m && m.habitName === habitName)
    return (
      mapping || {
        habitName,
        categoryIds: [],
        tags: [],
        difficulty: 5,
        primaryCategoryId: undefined,
      }
    )
  }

  const isHabitCompletedOnDate = (habitName: string, date: Date): boolean => {
    if (!date || isNaN(date.getTime())) {
      console.error("Invalid date provided to isHabitCompletedOnDate:", date)
      return false
    }

    try {
      const dateStr = format(date, "yyyy-MM-dd")
      if (!habitData || typeof habitData !== "object") {
        console.warn("habitData is not properly initialized")
        return false
      }
      return Array.isArray(habitData[dateStr]) && habitData[dateStr].includes(habitName)
    } catch (error) {
      console.error("Error checking habit completion status:", error)
      return false
    }
  }

  // Filter habit stats based on showUncompletedOnly
  const displayedHabitStats = showUncompletedOnly
    ? safeHabitStats.filter((habit) => !isHabitCompletedOnDate(habit.habitName, selectedDate))
    : safeHabitStats

  const getCompletionDatesForHabit = (habitName: string): Date[] => {
    return Object.keys(habitData)
      .filter((dateStr) => habitData[dateStr].includes(habitName))
      .map((dateStr) => parseISO(dateStr))
      .filter((date) => isValid(date))
      .sort((a, b) => b.getTime() - a.getTime())
  }

  const getLastCompletedTime = (habitName: string): string => {
    const completionDates = getCompletionDatesForHabit(habitName)
    if (completionDates.length === 0) return "Never"

    const lastCompleted = completionDates[0]
    const daysDiff = differenceInDays(new Date(), lastCompleted)

    if (daysDiff === 0) return "Today"
    if (daysDiff === 1) return "Yesterday"
    if (daysDiff < 7) return `${daysDiff} days ago`
    if (daysDiff < 30) return `${Math.floor(daysDiff / 7)} weeks ago`
    return `${Math.floor(daysDiff / 30)} months ago`
  }

  const getRecencyStyles = (habitName: string) => {
    const completionDates = getCompletionDatesForHabit(habitName)
    let daysDiff = 999

    if (completionDates.length > 0) {
      const lastCompleted = completionDates[0]
      daysDiff = differenceInDays(new Date(), lastCompleted)
    }

    if (daysDiff < 2) {
      return "!border-green-500/50 !shadow-[0_0_20px_rgba(34,197,94,0.2)] hover:!shadow-[0_0_30px_rgba(34,197,94,0.4)] hover:!border-green-500"
    } else if (daysDiff < 7) {
      return "!border-yellow-500/50 !shadow-[0_0_20px_rgba(234,179,8,0.2)] hover:!shadow-[0_0_30px_rgba(234,179,8,0.4)] hover:!border-yellow-500"
    } else {
      return "!border-red-500/50 !shadow-[0_0_20px_rgba(239,68,68,0.2)] hover:!shadow-[0_0_30px_rgba(239,68,68,0.4)] hover:!border-red-500"
    }
  }

  const getHabitProgress = (habitName: string): { current: number; target: number; percentage: number; onTrackPct: number } => {
    const mapping = getHabitMapping(habitName)
    const now = new Date()
    const startDate = startOfMonth(now)
    let target = 0

    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()

    if (mapping.frequency) {
      if (mapping.frequency.period === 'daily') {
        target = daysInMonth * mapping.frequency.target
      } else if (mapping.frequency.period === 'weekly') {
        target = Math.round((daysInMonth / 7) * mapping.frequency.target)
      } else if (mapping.frequency.period === 'monthly') {
        target = mapping.frequency.target
      }
    } else {
      // Fallback for legacy tags to monthly targets
      const hasDaily = mapping.tags.includes("daily")
      const hasWeekly = mapping.tags.includes("weekly")
      const hasMonthly = mapping.tags.includes("monthly")
      const has2xWeek = mapping.tags.includes("2x/week")
      const has3xWeek = mapping.tags.includes("3x/week")
      const has4xWeek = mapping.tags.includes("4x/week")

      if (hasDaily) target = daysInMonth
      else if (hasWeekly) target = Math.round((daysInMonth / 7) * 1)
      else if (hasMonthly) target = 1
      else if (has2xWeek) target = Math.round((daysInMonth / 7) * 2)
      else if (has3xWeek) target = Math.round((daysInMonth / 7) * 3)
      else if (has4xWeek) target = Math.round((daysInMonth / 7) * 4)
      else target = daysInMonth // default
    }

    const completionDates = getCompletionDatesForHabit(habitName)
    const current = completionDates.filter((date) => date >= startDate && date <= now).length
    const percentage = target > 0 ? Math.min((current / target) * 100, 100) : 0

    // Prorate target to today: how many completions were expected so far this month
    const dayOfMonth = now.getDate()
    const proratedExpected = target > 0 ? target * (dayOfMonth / daysInMonth) : 0
    const onTrackPct = proratedExpected > 0 ? (current / proratedExpected) * 100 : 100

    return { current, target, percentage, onTrackPct }
  }

  const handleToggleCompletion = (habitName: string, date: Date) => {
    const dateStr = formatDateKey(date)
    const isCompleted = isHabitCompletedOnDate(habitName, date)

    if (isCompleted) {
      setConfirmAction({ type: "remove", habitName, date: dateStr })
    } else {
      setConfirmAction({ type: "add", habitName, date: dateStr })
    }
  }

  const executeAction = () => {
    if (!confirmAction) return

    if (confirmAction.type === "add") {
      onAddCompletion(confirmAction.habitName, confirmAction.date)
    } else {
      onRemoveCompletion(confirmAction.habitName, confirmAction.date)
    }

    setConfirmAction(null)
  }

  const handleBulkComplete = async () => {
    if (selectedHabits.length === 0) return

    setIsBulkProcessing(true)
    setBulkProgress(0)

    const dateStr = formatDateKey(selectedDate)
    
    // Simulate background processing steps for each habit
    for (let i = 0; i <= selectedHabits.length; i++) {
      setBulkProgress(Math.round((i / selectedHabits.length) * 100))
      await new Promise(resolve => setTimeout(resolve, 200)) // Artificial delay for "processing" feel
    }

    onBulkComplete(selectedHabits, dateStr)
    
    // Finalize
    setTimeout(() => {
        setSelectedHabits([])
        setIsBulkProcessing(false)
        setBulkProgress(0)
        setShowBulkComplete(false)
    }, 500)
  }

  const formatDateLabel = (date: Date): string => {
    if (!date || isNaN(date.getTime())) {
      console.error("Invalid date provided to formatDateLabel:", date)
      return "Invalid date"
    }

    if (isToday(date)) return "Today"
    if (isYesterday(date)) return "Yesterday"
    return format(date, "MMM d, yyyy")
  }

  const getDifficultyColor = (difficulty: number) => {
    if (difficulty <= 3) return "text-green-600 dark:text-green-400"
    if (difficulty <= 6) return "text-yellow-600 dark:text-yellow-400"
    if (difficulty <= 8) return "text-orange-600 dark:text-orange-400"
    return "text-red-600 dark:text-red-400"
  }

  return {
    // State
    selectedDate,
    setSelectedDate,
    activeButton,
    setActiveButton,
    showCalendar,
    setShowCalendar,
    showBulkComplete,
    setShowBulkComplete,
    selectedHabits,
    setSelectedHabits,
    showHistory,
    setShowHistory,
    confirmAction,
    setConfirmAction,
    showUncompletedOnly,
    setShowUncompletedOnly,
    // Data
    safeHabitStats,
    displayedHabitStats,
    // Helper functions
    getHabitMapping,
    isHabitCompletedOnDate,
    getCompletionDatesForHabit,
    getLastCompletedTime,
    getRecencyStyles,
    getHabitProgress,
    handleToggleCompletion,
    executeAction,
    handleBulkComplete,
    formatDateLabel,
    getDifficultyColor,
    isBulkProcessing,
    bulkProgress,
  }
}