import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckSquare, Calendar } from "lucide-react"
import { HabitCompletionInterface } from "@/components/habit-completion-interface"
import { WeeklyNavigation } from "@/components/temporal-grid/weekly-navigation"
import { HeatmapCalendar } from "@/components/heatmap-calendar"
import type { ChecklistTabProps } from "./types"

export function ChecklistTab({
  habitData,
  habitStats,
  selectedWeekFromChart,
  setSelectedWeekFromChart,
  addCompletion,
  removeCompletion,
  bulkComplete,
  getCategoryById,
}: ChecklistTabProps) {
  // Convert habitStats to an array if it's not already
  const habitStatsArray = Array.isArray(habitStats) ? habitStats : [habitStats]

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                <CheckSquare className="h-5 w-5" />
                <span>Daily Habits</span>
              </CardTitle>
              <Button variant="outline" size="sm">
                <Calendar className="mr-2 h-4 w-4" />
                This Week
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <HabitCompletionInterface
              habitStats={habitStatsArray}
              categories={[]}
              habitMappings={[]}
              habitData={habitData}
              onAddCompletion={addCompletion}
              onRemoveCompletion={removeCompletion}
              onBulkComplete={bulkComplete}
              getCategoryById={getCategoryById}
            />
          </CardContent>
        </Card>

        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                <span>Weekly Overview</span>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <WeeklyNavigation
                habitStats={habitStatsArray}
                habitData={habitData}
                habitMappings={[]}
                onToggleCompletion={(habitName, date) => {
                  // Check if the habit is already completed on this date
                  const isCompleted = habitData[date]?.includes(habitName)
                  if (isCompleted) {
                    removeCompletion(habitName, date)
                  } else {
                    addCompletion(habitName, date)
                  }
                }}
                selectedWeek={selectedWeekFromChart}
              />
              <HeatmapCalendar
                habitData={habitData}
                habitStats={habitStatsArray}
                onDateSelect={(date) => setSelectedWeekFromChart(date)}
              />
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
