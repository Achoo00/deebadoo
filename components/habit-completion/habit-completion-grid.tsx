import { HabitCompletionCard } from "./habit-completion-card"
import type { HabitStats, Category } from "@/lib/types"

interface HabitCompletionGridProps {
    habitStats: HabitStats[]
    selectedDate: Date
    isHabitCompletedOnDate: (habitName: string, date: Date) => boolean
    getHabitProgress: (habitName: string) => { current: number; target: number; percentage: number }
    getRecencyStyles: (habitName: string) => string
    getCategoryById: (id: string) => Category | undefined
    getLastCompletedTime: (habitName: string) => string
    getDifficultyColor: (difficulty: number) => string
    getHabitMapping: (habitName: string) => any
    handleToggleCompletion: (habitName: string, date: Date) => void
}

export function HabitCompletionGrid({
    habitStats,
    selectedDate,
    isHabitCompletedOnDate,
    getHabitProgress,
    getRecencyStyles,
    getCategoryById,
    getLastCompletedTime,
    getDifficultyColor,
    getHabitMapping,
    handleToggleCompletion,
}: HabitCompletionGridProps) {
    return (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {habitStats.map((habit) => {
                const mapping = getHabitMapping(habit.habitName)
                const category = mapping.primaryCategoryId ? getCategoryById(mapping.primaryCategoryId) : undefined
                const isCompleted = isHabitCompletedOnDate(habit.habitName, selectedDate)
                const progress = getHabitProgress(habit.habitName)
                const recencyStyles = getRecencyStyles(habit.habitName)
                const lastCompletedTime = getLastCompletedTime(habit.habitName)
                const difficultyColor = getDifficultyColor(mapping.difficulty)

                return (
                    <HabitCompletionCard
                        key={habit.habitName}
                        habit={habit}
                        selectedDate={selectedDate}
                        isCompleted={isCompleted}
                        progress={progress}
                        recencyStyles={recencyStyles}
                        category={category}
                        lastCompletedTime={lastCompletedTime}
                        difficultyColor={difficultyColor}
                        difficulty={mapping.difficulty}
                        onToggle={() => handleToggleCompletion(habit.habitName, selectedDate)}
                    />
                )
            })}
        </div>
    )
}
