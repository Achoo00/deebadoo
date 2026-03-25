"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  addMonths,
  subMonths,
  isToday,
  startOfWeek,
  endOfWeek,
  differenceInDays,
} from "date-fns"
import { ChevronLeft, ChevronRight, Calendar, Info, Flag } from "lucide-react"
import type { HabitData, HabitStats, HabitCategoryMapping, HabitNote } from "@/lib/types"
import { calculateExpectedCompletions } from "@/lib/habit-analytics"

interface HeatmapCalendarProps {
  habitData: HabitData
  habitStats: HabitStats[]
  habitMappings?: HabitCategoryMapping[]
  selectedHabit?: string
  onDateSelect?: (date: Date, completions: string[]) => void
  onHabitSelect?: (habitName: string) => void
  notes?: HabitNote[]
}

interface DayData {
  date: Date
  completions: string[]
  intensity: number
  isCurrentMonth: boolean
}

export function HeatmapCalendar({
  habitData,
  habitStats,
  habitMappings,
  selectedHabit,
  onDateSelect,
  onHabitSelect,
  notes = []
}: HeatmapCalendarProps) {
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [viewMode, setViewMode] = useState<"all" | "habit">("all")
  const [hoveredDay, setHoveredDay] = useState<DayData | null>(null)

  // Calculate intensity levels for the calendar
  const calendarData = useMemo(() => {
    const monthStart = startOfMonth(currentMonth)
    const monthEnd = endOfMonth(currentMonth)
    const calendarStart = startOfWeek(monthStart)
    const calendarEnd = endOfWeek(monthEnd)

    const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd })

    // Calculate max completions for intensity scaling
    const allCompletionCounts = Object.values(habitData).map((habits) =>
      viewMode === "all" ? habits.length : selectedHabit ? (habits.includes(selectedHabit) ? 1 : 0) : 0,
    )
    const maxCompletions = Math.max(...allCompletionCounts, 1)

    return days.map((date) => {
      const dateStr = format(date, "yyyy-MM-dd")
      const dayCompletions = habitData[dateStr] || []

      let relevantCompletions: string[]
      let completionCount: number

      if (viewMode === "all") {
        relevantCompletions = dayCompletions
        completionCount = dayCompletions.length
      } else {
        relevantCompletions = selectedHabit && dayCompletions.includes(selectedHabit) ? [selectedHabit] : []
        completionCount = relevantCompletions.length
      }

      const intensity = completionCount / maxCompletions

      return {
        date,
        completions: relevantCompletions,
        intensity,
        isCurrentMonth: date >= monthStart && date <= monthEnd,
      }
    })
  }, [habitData, currentMonth, viewMode, selectedHabit])

  const expectedCompletions = useMemo(() => {
    if (!habitMappings) return 0;
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const daysInMonth = differenceInDays(monthEnd, monthStart) + 1;
    
    let expected = 0;
    if (viewMode === "habit" && selectedHabit) {
      const mapping = habitMappings.find(m => m.habitName === selectedHabit);
      if (mapping?.frequency) {
        expected = calculateExpectedCompletions(mapping.frequency, daysInMonth);
      }
    } else {
      habitStats.forEach(stat => {
        const mapping = habitMappings.find(m => m.habitName === stat.habitName);
        if (mapping?.frequency) {
          expected += calculateExpectedCompletions(mapping.frequency, daysInMonth);
        }
      });
    }
    return expected;
  }, [habitMappings, currentMonth, viewMode, selectedHabit, habitStats]);

  // Get intensity color class
  const getIntensityColor = (intensity: number, isCurrentMonth: boolean) => {
    if (!isCurrentMonth) {
      return "bg-muted/30 text-muted-foreground/50"
    }

    if (intensity === 0) {
      return "bg-muted hover:bg-muted/80 text-muted-foreground"
    } else if (intensity <= 0.25) {
      return "bg-green-100 hover:bg-green-200 text-green-800 dark:bg-green-900/30 dark:hover:bg-green-900/50 dark:text-green-300"
    } else if (intensity <= 0.5) {
      return "bg-green-200 hover:bg-green-300 text-green-900 dark:bg-green-800/50 dark:hover:bg-green-800/70 dark:text-green-200"
    } else if (intensity <= 0.75) {
      return "bg-green-400 hover:bg-green-500 text-white dark:bg-green-700 dark:hover:bg-green-600"
    } else {
      return "bg-green-600 hover:bg-green-700 text-white dark:bg-green-600 dark:hover:bg-green-500"
    }
  }

  const handleDateClick = (dayData: DayData) => {
    if (onDateSelect) {
      onDateSelect(dayData.date, dayData.completions)
    }
  }

  const navigateMonth = (direction: "prev" | "next") => {
    setCurrentMonth((prev) => (direction === "prev" ? subMonths(prev, 1) : addMonths(prev, 1)))
  }

  const hasNoteInMonth = (date: Date) => {
    const monthStart = startOfMonth(date)
    const monthEnd = endOfMonth(date)
    
    return notes.some(note => {
      const noteStart = new Date(note.startDate)
      const noteEnd = new Date(note.endDate)
      // Check if the note interval overlaps with the month interval
      return (noteStart <= monthEnd && noteEnd >= monthStart)
    })
  }

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

  return (
    <div className="space-y-4">
      {/* Controls */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Habit Heatmap Calendar
              </CardTitle>
              <CardDescription>Visual overview of your habit completion patterns</CardDescription>
            </div>

            <div className="flex items-center gap-2">
              <Select value={viewMode} onValueChange={(value: "all" | "habit") => setViewMode(value)}>
                <SelectTrigger className="w-32">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Habits</SelectItem>
                  <SelectItem value="habit">Single Habit</SelectItem>
                </SelectContent>
              </Select>

              {viewMode === "habit" && (
                <Select value={selectedHabit || ""} onValueChange={onHabitSelect}>
                  <SelectTrigger className="w-40">
                    <SelectValue placeholder="Select habit" />
                  </SelectTrigger>
                  <SelectContent>
                    {habitStats.map((habit) => (
                      <SelectItem key={habit.habitName} value={habit.habitName}>
                        {habit.habitName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>
        </CardHeader>

        <CardContent>
          {/* Month Navigation */}
          <div className="flex items-center justify-between mb-4">
            <Button variant="outline" size="sm" onClick={() => navigateMonth("prev")}>
              <ChevronLeft className="h-4 w-4" />
            </Button>

            <div className="flex items-center gap-3">
              <h3 className="text-lg font-semibold">{format(currentMonth, "MMMM yyyy")}</h3>
              {hasNoteInMonth(currentMonth) && (
                <div className="flex items-center text-red-500 animate-pulse" title="This month has notes">
                  <Flag className="h-4 w-4 fill-current" />
                </div>
              )}
            </div>

            <Button variant="outline" size="sm" onClick={() => navigateMonth("next")}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>

          {/* Calendar Grid */}
          <div className="space-y-2">
            {/* Week day headers */}
            <div className="grid grid-cols-7 gap-1 mb-2">
              {weekDays.map((day) => (
                <div key={day} className="text-center text-sm font-medium text-muted-foreground p-2">
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar days */}
            <div className="grid grid-cols-7 gap-1">
              {calendarData.map((dayData, index) => (
                <Popover key={index}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="ghost"
                      className={`
                        h-12 w-full p-1 text-xs font-medium transition-all cursor-pointer
                        ${getIntensityColor(dayData.intensity, dayData.isCurrentMonth)}
                        ${isToday(dayData.date) ? "ring-2 ring-blue-500" : ""}
                      `}
                      onClick={() => handleDateClick(dayData)}
                      onMouseEnter={() => setHoveredDay(dayData)}
                      onMouseLeave={() => setHoveredDay(null)}
                    >
                      <div className="flex flex-col items-center justify-center h-full">
                        <span>{format(dayData.date, "d")}</span>
                        {dayData.completions.length > 0 && <div className="w-1 h-1 bg-current rounded-full mt-1" />}
                      </div>
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64" side="top">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">{format(dayData.date, "MMM d, yyyy")}</h4>
                        <Badge variant="secondary">
                          {dayData.completions.length} completion{dayData.completions.length !== 1 ? "s" : ""}
                        </Badge>
                      </div>

                      {dayData.completions.length > 0 ? (
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Completed habits:</p>
                          <div className="space-y-1">
                            {dayData.completions.map((habit) => (
                              <div key={habit} className="text-sm font-medium">
                                • {habit}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm text-muted-foreground">No habits completed</p>
                      )}

                      {isToday(dayData.date) && (
                        <Badge variant="outline" className="text-xs">
                          Today
                        </Badge>
                      )}
                    </div>
                  </PopoverContent>
                </Popover>
              ))}
            </div>
          </div>

          {/* Legend */}
          <div className="flex items-center justify-between mt-6 pt-4 border-t">
            <div className="flex items-center gap-2">
              <span className="text-sm text-muted-foreground">Less</span>
              <div className="flex gap-1">
                <div className="w-3 h-3 bg-muted rounded-sm" />
                <div className="w-3 h-3 bg-green-100 dark:bg-green-900/30 rounded-sm" />
                <div className="w-3 h-3 bg-green-200 dark:bg-green-800/50 rounded-sm" />
                <div className="w-3 h-3 bg-green-400 dark:bg-green-700 rounded-sm" />
                <div className="w-3 h-3 bg-green-600 dark:bg-green-600 rounded-sm" />
              </div>
              <span className="text-sm text-muted-foreground">More</span>
            </div>

            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Info className="h-4 w-4" />
              <span>
                {viewMode === "all"
                  ? "Color intensity shows total daily completions"
                  : `Showing completions for ${selectedHabit || "selected habit"}`}
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <Card>
        <CardContent className="pt-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">
                {calendarData.filter((day) => day.completions.length > 0 && day.isCurrentMonth).length}
              </p>
              <p className="text-sm text-muted-foreground">Active Days</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold flex items-baseline justify-center gap-1">
                {calendarData.filter((day) => day.isCurrentMonth).reduce((sum, day) => sum + day.completions.length, 0)}
                {expectedCompletions > 0 && <span className="text-lg text-muted-foreground">/ {expectedCompletions}</span>}
              </p>
              <p className="text-sm text-muted-foreground">
                {expectedCompletions > 0 ? "Actual / Expected" : "Total Completions"}
              </p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">
                {Math.round(
                  (calendarData.filter((day) => day.completions.length > 0 && day.isCurrentMonth).length /
                    calendarData.filter((day) => day.isCurrentMonth).length) *
                    100,
                )}
                %
              </p>
              <p className="text-sm text-muted-foreground">Consistency Rate</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">
                {Math.max(...calendarData.filter((day) => day.isCurrentMonth).map((day) => day.completions.length), 0)}
              </p>
              <p className="text-sm text-muted-foreground">Best Day</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
