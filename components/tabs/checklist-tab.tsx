import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { CheckSquare, Calendar } from "lucide-react"
import { HabitCompletionInterface } from "@/components/habit-completion-interface"
import { WeeklyNavigation } from "@/components/temporal-grid/weekly-navigation"
import { HeatmapCalendar } from "@/components/heatmap-calendar"
import type { ChecklistTabProps } from "./types"
import { DailyHabitsSidebar } from "@/components/habits/daily-habits-sidebar"
import { NotesSection } from "@/components/notes-section"

export function ChecklistTab({
  habitData,
  habitStats,
  selectedWeekFromChart,
  setSelectedWeekFromChart,
  addCompletion,
  removeCompletion,
  bulkComplete,
  getCategoryById,
  habitMappings = [],
  categories = [],
  tags = [],
  notes = [],
  onAddNote,
  onDeleteNote
}: ChecklistTabProps) {
  // Debug logs for data flow
  console.group('[ChecklistTab] Data Received');
  console.log('Habit Data:', habitData);
  console.log('Habit Stats:', habitStats);
  console.log('Habit Mappings:', habitMappings);
  console.log('Categories:', categories);
  console.log('Tags:', tags);
  console.groupEnd();
  // Convert habitStats to an array if it's not already
  const habitStatsArray = Array.isArray(habitStats) ? habitStats : [habitStats];

  // Log the processed habit stats array
  console.log('[ChecklistTab] Processed Habit Stats Array:', habitStatsArray);

  // Log when the component renders
  console.log('[ChecklistTab] Rendering component');

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left column - Habit Checklist */}
      <div className="lg:col-span-2 space-y-6">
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
              categories={categories}
              habitMappings={habitMappings}
              habitData={habitData}
              onAddCompletion={addCompletion}
              onRemoveCompletion={removeCompletion}
              onBulkComplete={bulkComplete}
              getCategoryById={getCategoryById}
            />
          </CardContent>
        </Card>
      </div>

      {/* Right column - Sidebar & Heatmap */}
      <div className="lg:col-span-1 space-y-6">
        <DailyHabitsSidebar
          habitData={habitData}
          habitMappings={habitMappings}
          habitStats={habitStatsArray}
        />
        <HeatmapCalendar
          habitData={habitData}
          habitStats={habitStatsArray}
          habitMappings={habitMappings}
          notes={notes}
          onDateSelect={(date) => setSelectedWeekFromChart(date)}
        />
        <NotesSection
          notes={notes}
          onAddNote={onAddNote || (() => {})}
          onDeleteNote={onDeleteNote || (() => {})}
        />
      </div>
    </div>
  )
}
