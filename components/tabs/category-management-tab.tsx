import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CategoryManager } from "@/components/category-manager"
import { HabitCategoryAssignment } from "@/components/habit-category-assignment"
import type { CategoryManagementTabProps } from "./types"

export function CategoryManagementTab({
  habitData,
  habitStats,
  categories,
  tags,
  habitMappings,
  getCategoryById,
  getTagById,
  addCategory,
  updateCategory,
  deleteCategory,
  addTag,
  updateTag,
  deleteTag,
  addHabitMapping,
  removeHabitMapping,
  editHabitMapping,
  updateHabitMapping,
}: CategoryManagementTabProps) {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Categories & Tags</CardTitle>
        </CardHeader>
        <CardContent>
          <CategoryManager
            categories={categories}
            tags={tags}
            onAddCategory={addCategory}
            onUpdateCategory={updateCategory}
            onDeleteCategory={deleteCategory}
            onAddTag={addTag}
            onUpdateTag={updateTag}
            onDeleteTag={deleteTag}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Habit Categories</CardTitle>
        </CardHeader>
        <CardContent>
          <HabitCategoryAssignment
            habits={Object.entries(habitData).flatMap(([date, habits]) => 
              habits.map(habitName => ({
                habitName,
                totalCompletions: 0,
                weeklyFrequency: 0,
                daysSinceLastCompletion: 0,
                completionsThisMonth: 0,
                currentStreak: 0,
                longestStreak: 0,
                completionRate: 0
              }))
            ).filter((habit, index, self) => 
              index === self.findIndex(h => h.habitName === habit.habitName)
            )}
            categories={categories}
            tags={tags}
            habitMappings={habitMappings}
            onUpdateMapping={(habitName, mapping) => {
              if (mapping.primaryCategoryId) {
                // If we need to update the primary category, use updateHabitMapping
                updateHabitMapping(habitName, { primaryCategoryId: mapping.primaryCategoryId });
              } else {
                // For other updates, ensure we have the required fields with defaults
                const newMapping = { 
                  ...mapping, 
                  habitName,
                  tags: mapping.tags || [],
                  categoryIds: mapping.categoryIds || [],
                  difficulty: mapping.difficulty || 5
                };
                addHabitMapping(habitName, newMapping);
              }
            }}
            getCategoryById={getCategoryById}
            getTagById={getTagById}
          />
        </CardContent>
      </Card>
    </div>
  )
}
