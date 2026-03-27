"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Check, History, Plus, Trash2, Filter } from "lucide-react"
import { isValid } from "date-fns"
import type { HabitStats, Category, HabitData, HabitCategoryMapping } from "@/lib/types"
import { useHabitCompletion } from "@/hooks/use-habit-completion"
import { DateNavigator } from "@/components/habit-completion/date-navigator"
import { HabitCompletionGrid } from "@/components/habit-completion/habit-completion-grid"
import { BulkCompleteDialog } from "@/components/habit-completion/bulk-complete-dialog"

// Safe date formatting utility
const format = (date: Date, formatStr: string): string => {
  if (!date || !isValid(date)) {
    console.error("Invalid date provided to format:", date)
    return "Invalid date"
  }
  try {
    return require("date-fns").format(date, formatStr)
  } catch (error) {
    console.error("Error formatting date:", error)
    return "Invalid date"
  }
}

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
  const {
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
    safeHabitStats,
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
    showUncompletedOnly,
    setShowUncompletedOnly,
    displayedHabitStats,
  } = useHabitCompletion({
    habitStats,
    habitMappings,
    habitData,
    onAddCompletion,
    onRemoveCompletion,
    onBulkComplete,
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-pulse text-cyan-400">Loading habit data...</div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header Card */}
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
            {/* Date Navigator */}
            <DateNavigator
              selectedDate={selectedDate}
              activeButton={activeButton}
              showCalendar={showCalendar}
              setSelectedDate={setSelectedDate}
              setActiveButton={setActiveButton}
              setShowCalendar={setShowCalendar}
              formatDateLabel={formatDateLabel}
            />

            {/* Action Buttons */}
            <div className="flex gap-2 ml-auto">
              <Button
                variant={showUncompletedOnly ? "default" : "outline"}
                size="default"
                className="rounded-xl bg-transparent"
                onClick={() => setShowUncompletedOnly(!showUncompletedOnly)}
              >
                <Filter className="h-4 w-4 mr-2" />
                {showUncompletedOnly ? "Show All" : "Uncompleted Only"}
              </Button>

              <Dialog open={showBulkComplete} onOpenChange={setShowBulkComplete}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="default" className="rounded-xl bg-transparent">
                    <Plus className="h-4 w-4 mr-2" />
                    Bulk Complete
                  </Button>
                </DialogTrigger>
                <BulkCompleteDialog
                  open={showBulkComplete}
                  onOpenChange={setShowBulkComplete}
                  habitStats={safeHabitStats}
                  selectedHabits={selectedHabits}
                  setSelectedHabits={setSelectedHabits}
                  handleBulkComplete={handleBulkComplete}
                  isProcessing={isBulkProcessing}
                  progress={bulkProgress}
                />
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
                            {completionDates.length === 0 && (
                              <p className="text-sm text-muted-foreground">No completions yet</p>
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
      <HabitCompletionGrid
        habitStats={displayedHabitStats}
        selectedDate={selectedDate}
        isHabitCompletedOnDate={isHabitCompletedOnDate}
        getHabitProgress={getHabitProgress}
        getRecencyStyles={getRecencyStyles}
        getCategoryById={getCategoryById}
        getLastCompletedTime={getLastCompletedTime}
        getDifficultyColor={getDifficultyColor}
        getHabitMapping={getHabitMapping}
        handleToggleCompletion={handleToggleCompletion}
      />

      {/* Confirmation Dialog */}
      <Dialog open={!!confirmAction} onOpenChange={(open) => !open && setConfirmAction(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmAction?.type === "add" ? "Complete Habit" : "Remove Completion"}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.type === "add"
                ? `Mark "${confirmAction.habitName}" as completed for ${formatDateLabel(selectedDate)}?`
                : `Remove completion for "${confirmAction?.habitName}" on ${formatDateLabel(selectedDate)}?`}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirmAction(null)}>
              Cancel
            </Button>
            <Button onClick={executeAction}>Confirm</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
