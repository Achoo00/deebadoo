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
import { format, parseISO, isToday, isYesterday } from "date-fns"
import { CalendarIcon, Check, History, Plus, Trash2, Zap } from "lucide-react"
import type { HabitStats, Category, HabitData, HabitCategoryMapping } from "@/lib/types"

interface HabitCompletionInterfaceProps {
  habitStats: HabitStats[]
  categories: Category[]
  habitMappings: HabitCategoryMapping[]
  habitData: HabitData
  onAddCompletion: (habitName: string, date: string) => void
  onRemoveCompletion: (habitName: string, date: string) => void
  onBulkComplete: (habitNames: string[], date: string) => void
  getCategoryById: (id: string) => Category | undefined
}

export function HabitCompletionInterface({
  habitStats,
  categories,
  habitMappings,
  habitData,
  onAddCompletion,
  onRemoveCompletion,
  onBulkComplete,
  getCategoryById,
}: HabitCompletionInterfaceProps) {
  const [selectedDate, setSelectedDate] = useState<Date>(new Date())
  const [showCalendar, setShowCalendar] = useState(false)
  const [showBulkComplete, setShowBulkComplete] = useState(false)
  const [selectedHabits, setSelectedHabits] = useState<string[]>([])
  const [showHistory, setShowHistory] = useState(false)
  const [confirmAction, setConfirmAction] = useState<{
    type: "add" | "remove"
    habitName: string
    date: string
  } | null>(null)

  const getHabitMapping = (habitName: string): HabitCategoryMapping => {
    return (
      habitMappings.find((m) => m.habitName === habitName) || {
        habitName,
        categoryIds: [],
        tags: [],
        difficulty: 5,
      }
    )
  }

  const isHabitCompletedOnDate = (habitName: string, date: Date): boolean => {
    const dateStr = format(date, "yyyy-MM-dd")
    return habitData[dateStr]?.includes(habitName) || false
  }

  const getCompletionDatesForHabit = (habitName: string): Date[] => {
    return Object.keys(habitData)
      .filter((dateStr) => habitData[dateStr].includes(habitName))
      .map((dateStr) => parseISO(dateStr))
      .sort((a, b) => b.getTime() - a.getTime())
  }

  const handleToggleCompletion = (habitName: string, date: Date) => {
    const dateStr = format(date, "yyyy-MM-dd")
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

    const dateStr = format(selectedDate, "yyyy-MM-dd")
    onBulkComplete(selectedHabits, dateStr)
    setSelectedHabits([])
    setShowBulkComplete(false)
  }

  const formatDateLabel = (date: Date): string => {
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
                <Button variant="outline" className="justify-start bg-transparent">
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
                      setShowCalendar(false)
                    }
                  }}
                  initialFocus
                />
              </PopoverContent>
            </Popover>

            {/* Quick Date Buttons */}
            <Button
              variant={isToday(selectedDate) ? "default" : "outline"}
              size="sm"
              onClick={() => setSelectedDate(new Date())}
            >
              Today
            </Button>
            <Button
              variant={isYesterday(selectedDate) ? "default" : "outline"}
              size="sm"
              onClick={() => {
                const yesterday = new Date()
                yesterday.setDate(yesterday.getDate() - 1)
                setSelectedDate(yesterday)
              }}
            >
              Yesterday
            </Button>

            {/* Action Buttons */}
            <div className="flex gap-2 ml-auto">
              <Dialog open={showBulkComplete} onOpenChange={setShowBulkComplete}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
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
                    {habitStats.map((habit) => (
                      <div key={habit.habitName} className="flex items-center space-x-2">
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
                        <label htmlFor={habit.habitName} className="text-sm font-medium">
                          {habit.habitName}
                        </label>
                      </div>
                    ))}
                  </div>
                  <DialogFooter>
                    <Button variant="outline" onClick={() => setShowBulkComplete(false)}>
                      Cancel
                    </Button>
                    <Button onClick={handleBulkComplete} disabled={selectedHabits.length === 0}>
                      Complete {selectedHabits.length} Habits
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>

              <Dialog open={showHistory} onOpenChange={setShowHistory}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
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
                    {habitStats.map((habit) => {
                      const completionDates = getCompletionDatesForHabit(habit.habitName)
                      return (
                        <div key={habit.habitName} className="border rounded-lg p-3">
                          <h4 className="font-medium mb-2">{habit.habitName}</h4>
                          <div className="space-y-1">
                            {completionDates.slice(0, 10).map((date) => (
                              <div key={date.toISOString()} className="flex items-center justify-between text-sm">
                                <span>{format(date, "MMM d, yyyy")}</span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleToggleCompletion(habit.habitName, date)}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </Button>
                              </div>
                            ))}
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

      {/* Habit Completion Grid */}
      <div className="grid gap-4">
        {habitStats.map((habit) => {
          const mapping = getHabitMapping(habit.habitName)
          const primaryCategory = mapping.primaryCategoryId ? getCategoryById(mapping.primaryCategoryId) : null
          const isCompleted = isHabitCompletedOnDate(habit.habitName, selectedDate)
          const completionDates = getCompletionDatesForHabit(habit.habitName)

          return (
            <Card key={habit.habitName} className={`transition-all ${isCompleted ? "ring-2 ring-green-500" : ""}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Button
                      variant={isCompleted ? "default" : "outline"}
                      size="sm"
                      onClick={() => handleToggleCompletion(habit.habitName, selectedDate)}
                      className={isCompleted ? "bg-green-600 hover:bg-green-700" : ""}
                    >
                      <Check className="h-4 w-4" />
                    </Button>

                    <div>
                      <h3 className="font-medium">{habit.habitName}</h3>
                      <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        {primaryCategory && (
                          <Badge variant="secondary" className="text-xs">
                            <span className="mr-1">{primaryCategory.icon}</span>
                            {primaryCategory.name}
                          </Badge>
                        )}
                        <span className={getDifficultyColor(mapping.difficulty)}>
                          Difficulty: {mapping.difficulty}/10
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 text-sm">
                    <div className="text-center">
                      <p className="font-medium">{habit.totalCompletions}</p>
                      <p className="text-muted-foreground">Total</p>
                    </div>
                    <div className="text-center">
                      <p className="font-medium">{habit.currentStreak || 0}</p>
                      <p className="text-muted-foreground">Streak</p>
                    </div>
                    <div className="text-center">
                      <p className="font-medium flex items-center gap-1">
                        <Zap className="h-3 w-3" />
                        {Math.round(mapping.difficulty * 10)}
                      </p>
                      <p className="text-muted-foreground">Est. XP</p>
                    </div>
                  </div>
                </div>

                {/* Recent completions indicator */}
                {completionDates.length > 0 && (
                  <div className="mt-3 pt-3 border-t">
                    <p className="text-xs text-muted-foreground mb-1">Recent completions:</p>
                    <div className="flex gap-1">
                      {completionDates.slice(0, 7).map((date) => (
                        <div
                          key={date.toISOString()}
                          className="w-2 h-2 rounded-full bg-green-500"
                          title={format(date, "MMM d, yyyy")}
                        />
                      ))}
                    </div>
                  </div>
                )}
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
            <Button variant="outline" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button onClick={executeAction}>{confirmAction?.type === "add" ? "Mark Complete" : "Remove"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
