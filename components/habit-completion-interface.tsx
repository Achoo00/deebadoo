"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Progress } from "@/components/ui/progress"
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
import { CalendarIcon, Check, History, Plus, Trash2, Zap, Clock } from "lucide-react"
import type { HabitStats, Category, HabitData, HabitCategoryMapping } from "@/lib/types"
import { formatDateKey } from "@/lib/date-utils"

interface HabitCompletionInterfaceProps {
  habitStats: HabitStats[]
  categories: Category[]
  habitMappings: HabitCategoryMapping[]
  habitData: HabitData
  onAddCompletion: (habitName: string, date: string) => void
  onRemoveCompletion: (habitName: string, date: string) => void
  onBulkComplete: (habitNames: string[], date: string) => void
  getCategoryById: (id: string) => Category | undefined
  isLoading?: boolean
}

export function HabitCompletionInterface({
  habitStats = [],
  categories = [],
  habitMappings = [],
  habitData = {},
  onAddCompletion,
  onRemoveCompletion,
  onBulkComplete,
  getCategoryById,
  isLoading = false,
}: HabitCompletionInterfaceProps) {
  // Debug logs for props
  console.group('[HabitCompletionInterface] Rendering')
  console.log('habitStats:', {
    count: habitStats.length,
    sample: habitStats.slice(0, 2) // Show first 2 for debugging
  })
  console.log('habitMappings:', {
    count: habitMappings.length,
    sample: habitMappings.slice(0, 2) // Show first 2 for debugging
  })
  console.log('categories:', {
    count: categories.length,
    sample: categories.slice(0, 2) // Show first 2 for debugging
  })
  console.log('habitData keys:', Object.keys(habitData))
  console.groupEnd()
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

  // Ensure habitMappings is always an array
  const safeHabitMappings = Array.isArray(habitMappings) ? habitMappings : []

  if (!Array.isArray(habitMappings)) {
    console.warn("habitMappings is not an array, using empty array as fallback")
  }

  // Get all unique habits from habitData
  const allHabits = new Set<string>()
  Object.values(habitData).forEach(habits => {
    if (Array.isArray(habits)) {
      habits.forEach(habit => {
        if (typeof habit === 'string' && habit.trim()) {
          allHabits.add(habit.trim())
        }
      })
    }
  })

  console.log('All unique habits from habitData:', Array.from(allHabits))

  // Merge habits from habitData with habitStats
  const safeHabitStats = Array.from(allHabits).map(habitName => {
    const existingStat = habitStats.find(stat => stat && stat.habitName === habitName)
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
      completionRate: 0
    }
  })

  const getHabitMapping = (habitName: string): HabitCategoryMapping => {
    // Find existing mapping or return default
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
    // Check if date is valid
    if (!date || isNaN(date.getTime())) {
      console.error("Invalid date provided to isHabitCompletedOnDate:", date)
      return false
    }

    try {
      const dateStr = format(date, "yyyy-MM-dd")
      // Ensure habitData exists and has the date key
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

  const getCompletionDatesForHabit = (habitName: string): Date[] => {
    return Object.keys(habitData)
      .filter((dateStr) => habitData[dateStr].includes(habitName))
      .map((dateStr) => parseISO(dateStr))
      .filter((date) => isValid(date)) // Filter out invalid dates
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
    let daysDiff = 999 // Default to "Never" / Red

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

  const getHabitProgress = (habitName: string): { current: number; target: number; percentage: number } => {
    const mapping = getHabitMapping(habitName)
    const now = new Date()
    let startDate: Date
    let target: number

    // Determine period and target based on tags
    const hasDaily = mapping.tags.includes("daily")
    const hasWeekly = mapping.tags.includes("weekly")
    const hasMonthly = mapping.tags.includes("monthly")
    const has2xWeek = mapping.tags.includes("2x/week")
    const has3xWeek = mapping.tags.includes("3x/week")
    const has4xWeek = mapping.tags.includes("4x/week")

    if (hasDaily) {
      startDate = startOfMonth(now)
      target = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() // Days in current month
    } else if (hasWeekly) {
      startDate = startOfWeek(now, { weekStartsOn: 1 }) // Monday
      target = 1
    } else if (hasMonthly) {
      startDate = startOfMonth(now)
      target = 1
    } else if (has2xWeek) {
      startDate = startOfWeek(now, { weekStartsOn: 1 })
      target = 2
    } else if (has3xWeek) {
      startDate = startOfWeek(now, { weekStartsOn: 1 })
      target = 3
    } else if (has4xWeek) {
      startDate = startOfWeek(now, { weekStartsOn: 1 })
      target = 4
    } else {
      // Default to weekly
      startDate = startOfWeek(now, { weekStartsOn: 1 })
      target = 1
    }

    // Count completions in the period
    const completionDates = getCompletionDatesForHabit(habitName)
    const current = completionDates.filter((date) => date >= startDate && date <= now).length
    const percentage = target > 0 ? Math.min((current / target) * 100, 100) : 0

    return { current, target, percentage }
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

  const handleBulkComplete = () => {
    if (selectedHabits.length === 0) return

    const dateStr = formatDateKey(selectedDate)
    onBulkComplete(selectedHabits, dateStr)
    setSelectedHabits([])
    setShowBulkComplete(false)
  }

  const formatDateLabel = (date: Date): string => {
    // Check if date is valid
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

  // Add loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-pulse text-cyan-400">Loading habit data...</div>
      </div>
    )
  }

  // Ensure habitStats is an array
  if (!Array.isArray(habitStats)) {
    console.warn("habitStats is not an array, using empty array as fallback")
  }

  return (
    <div className="space-y-6">
      {/* Date Selection and Actions */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Check className="h-5 w-5" />
            Habit Completion
          </CardTitle>
          <CardDescription>Mark habits as completed and manage your completion history</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap items-center gap-4">
            {/* Date Picker */}
            <Popover open={showCalendar} onOpenChange={setShowCalendar}>
              <PopoverTrigger asChild>
                <Button variant="outline" className="justify-start bg-transparent rounded-xl">
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {formatDateLabel(selectedDate)}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  mode="single"
                  selected={selectedDate}
                  onSelect={(date) => {
                    if (date) {
                      setSelectedDate(date)
                      if (isToday(date)) {
                        setActiveButton("today")
                      } else if (isYesterday(date)) {
                        setActiveButton("yesterday")
                      } else {
                        setActiveButton("custom")
                      }
                      setShowCalendar(false)
                    }
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            {/* Quick Date Buttons */}
            <Button
              variant={activeButton === "today" ? "default" : "outline"}
              size="default"
              className="rounded-xl"
              onClick={() => {
                setSelectedDate(new Date())
                setActiveButton("today")
              }}
            >
              Today
            </Button>
            <Button
              variant={activeButton === "yesterday" ? "default" : "outline"}
              size="default"
              className="rounded-xl"
              onClick={() => {
                const yesterday = new Date()
                yesterday.setDate(yesterday.getDate() - 1)
                setSelectedDate(yesterday)
                setActiveButton("yesterday")
              }}
            >
              Yesterday
            </Button>

            {/* Action Buttons */}
            <div className="flex gap-2 ml-auto">
              <Dialog open={showBulkComplete} onOpenChange={setShowBulkComplete}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="default" className="rounded-xl bg-transparent">
                    <Plus className="h-4 w-4 mr-2" />
                    Bulk Complete
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Bulk Complete Habits</DialogTitle>
                    <DialogDescription>
                      Select multiple habits to mark as completed for {formatDateLabel(selectedDate)}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-2 max-h-60 overflow-y-auto">
                    {safeHabitStats.map((habit) => (
                      <label
                        key={habit.habitName}
                        className="flex items-center gap-3 p-2 rounded-lg hover:bg-accent cursor-pointer transition-colors"
                        htmlFor={habit.habitName}
                      >
                        <Checkbox
                          id={habit.habitName}
                          checked={selectedHabits.includes(habit.habitName)}
                          onCheckedChange={(checked) => {
                            if (checked) {
                              setSelectedHabits([...selectedHabits, habit.habitName])
                            } else {
                              setSelectedHabits(selectedHabits.filter((name) => name !== habit.habitName))
                            }
                          }}
                        />
                        <span className="text-sm font-medium flex-1">
                          {habit.habitName}
                        </span>
                      </label>
                    ))}
                  </div>
                  <DialogFooter>
                    <Button
                      variant="outline"
                      className="rounded-xl bg-transparent"
                      onClick={() => setShowBulkComplete(false)}
                    >
                      Cancel
                    </Button>
                    <Button className="rounded-xl" onClick={handleBulkComplete} disabled={selectedHabits.length === 0}>
                      Complete {selectedHabits.length} Habits
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={showHistory} onOpenChange={setShowHistory}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="default" className="rounded-xl bg-transparent">
                    <History className="h-4 w-4 mr-2" />
                    History
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-2xl">
                  <DialogHeader>
                    <DialogTitle>Completion History</DialogTitle>
                    <DialogDescription>View and manage your habit completion history</DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4 max-h-96 overflow-y-auto">
                    {safeHabitStats.map((habit) => {
                      const completionDates = getCompletionDatesForHabit(habit.habitName)
                      return (
                        <div key={habit.habitName} className="border rounded-lg p-3">
                          <h4 className="font-medium mb-2">{habit.habitName}</h4>
                          <div className="space-y-1">
                            {completionDates.slice(0, 10).map((date, index) => {
                              if (!isValid(date)) {
                                console.warn("Invalid date found in completionDates:", date)
                                return null
                              }
                              const dateKey = `${habit.habitName}-${date.toISOString()}-${index}`
                              return (
                                <div key={dateKey} className="flex items-center justify-between text-sm">
                                  <span>{format(date, "MMM d, yyyy")}</span>
                                  <Button
                                    variant="ghost"
                                    size="sm"
                                    className="rounded-xl"
                                    onClick={() => handleToggleCompletion(habit.habitName, date)}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </div>
                              )
                            })}
                            {completionDates.length > 10 && (
                              <p className="text-xs text-muted-foreground">
                                ... and {completionDates.length - 10} more
                              </p>
                            )}
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* ... */}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {safeHabitStats.map((habit) => {
          const mapping = getHabitMapping(habit.habitName)
          const primaryCategory = mapping.primaryCategoryId ? getCategoryById(mapping.primaryCategoryId) : null
          const isCompleted = isHabitCompletedOnDate(habit.habitName, selectedDate)
          const lastCompleted = getLastCompletedTime(habit.habitName)
          const progress = getHabitProgress(habit.habitName)
          const primaryTag =
            mapping.tags.find((tag) => ["daily", "weekly", "monthly", "2x/week", "3x/week", "4x/week"].includes(tag)) ||
            "weekly"

          const recencyStyles = getRecencyStyles(habit.habitName)

          return (
            <Card
              key={habit.habitName}
              className={`transition-all cyberpunk-card ${isCompleted ? "ring-2 ring-cyan-500" : ""} ${recencyStyles}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start gap-3 flex-1">
                    <Button
                      variant={isCompleted ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleToggleCompletion(habit.habitName, selectedDate)}
                      className={`rounded-xl p-2 ${isCompleted ? "bg-cyan-600 hover:bg-cyan-700 border-cyan-500" : "border-cyan-500/30 hover:border-cyan-500"}`}
                    >
                      <Check className="h-4 w-4" />
                    </Button>
                    <div className="flex-1">
                      <h3 className="font-semibold">{habit.habitName}</h3>
                      <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1">
                        {primaryCategory && (
                          <Badge
                            variant="secondary"
                            style={{ backgroundColor: `${primaryCategory.color}20`, color: primaryCategory.color }}
                          >
                            {primaryCategory.name}
                          </Badge>
                        )}
                        <Badge variant="outline">{primaryTag}</Badge>
                        <Badge variant="outline" className={getDifficultyColor(mapping.difficulty)}>
                          <Zap className="h-3 w-3 mr-1" /> {mapping.difficulty}
                        </Badge>
                      </div>
                    </div>
                  </div>
                  <div className="text-xs text-muted-foreground text-right">
                    <div className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {lastCompleted}
                    </div>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <span className="text-xs font-medium text-muted-foreground">Progress</span>
                    <span className="text-xs font-bold">
                      {progress.current}/{progress.target}
                    </span>
                  </div>
                  <Progress value={progress.percentage} className="h-2" />
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Confirmation Dialog */}
      <Dialog open={!!confirmAction} onOpenChange={() => setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{confirmAction?.type === "add" ? "Mark as Completed" : "Remove Completion"}</DialogTitle>
            <DialogDescription>
              {confirmAction?.type === "add"
                ? `Mark "${confirmAction.habitName}" as completed for ${formatDateLabel(selectedDate)}?`
                : `Remove completion of "${confirmAction?.habitName}" for ${formatDateLabel(selectedDate)}?`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" className="rounded-xl bg-transparent" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button
              className="rounded-xl"
              onClick={executeAction}
              variant={confirmAction?.type === "add" ? "default" : "destructive"}
            >
              {confirmAction?.type === "add" ? "Mark Complete" : "Remove"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
