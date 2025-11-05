import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus } from "lucide-react"
import { HabitManagement } from "@/components/habit-management"
import type { HabitManagementTabProps } from "./types"

export function HabitManagementTab({
  habitData,
  habitStats,
  categories,
  tags,
  habitMappings,
  getCategoryById,
  getTagById,
  addHabit,
  removeHabit,
  editHabitName,
  onUpdateMapping,
}: HabitManagementTabProps) {
  // Ensure habitStats is always an array for the HabitManagement component
  const habitStatsArray = Array.isArray(habitStats) ? habitStats : [habitStats];
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <Plus className="h-5 w-5" />
              <span>Manage Habits</span>
            </CardTitle>
          </div>
        </CardHeader>
        <CardContent>
          <HabitManagement
            habitStats={habitStatsArray}
            categories={categories}
            tags={tags}
            habitMappings={habitMappings}
            onAddHabit={addHabit}
            onRemoveHabit={removeHabit}
            onEditHabitName={editHabitName}
            onUpdateMapping={onUpdateMapping}
            getCategoryById={getCategoryById}
            getTagById={getTagById}
          />
        </CardContent>
      </Card>
    </div>
  )
}