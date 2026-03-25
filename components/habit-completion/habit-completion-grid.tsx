import { useState } from "react"
import { HabitCompletionCard } from "./habit-completion-card"
import type { HabitStats, Category } from "@/lib/types"
import { calculateXPForCompletion, calculateStreakForHabit, calculateConsistencyScore } from "@/lib/xp-system"

interface HabitCompletionGridProps {
    habitStats: HabitStats[]
    selectedDate: Date
    isHabitCompletedOnDate: (habitName: string, date: Date) => boolean
    getHabitProgress: (habitName: string) => { current: number; target: number; percentage: number; onTrackPct: number }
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
    const [processingHabit, setProcessingHabit] = useState<string | null>(null)

    const handleToggle = async (habitName: string, date: Date) => {
        setProcessingHabit(habitName)
        try {
            await Promise.resolve(handleToggleCompletion(habitName, date))
        } finally {
            // Brief delay so the spinner is visually noticeable
            setTimeout(() => setProcessingHabit(null), 300)
        }
    }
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

                // Calculate Potential XP
                // We use mock values for streak/consistency if actual data isn't easily available here without full habitData
                // But wait, we don't have habitData passed here, only habitStats. 
                // We can use habit.currentStreak and calculateConsistencyScore if we had habitData.
                // However, the `habitStats` object has `currentStreak`. 
                // We need consistency score. `habitStats` doesn't have it explicitly in the interface shown in `types.ts` earlier, 
                // but checking `calculateHabitXPStats` in `xp-system.ts`, it returns `consistencyScore`.
                // Let's assume we can get it or approximate it. 
                // Wait, `habitStats` in `types.ts` DOES NOT have `consistencyScore`. `HabitXPStats` does.
                // But `HabitCompletionGrid` receives `HabitStats[]`.
                // Checking `types.ts`: `HabitStats` has `currentStreak`.
                // We might need to approximate consistency or update `HabitCompletionGrid` to receive more data.
                // For now, let's look at `calculateXPForCompletion`. It needs: baseDifficulty, daysSinceLastCompletion, streak, consistencyScore.
                // We have `mapping.difficulty`, `habit.daysSinceLastCompletion`, `habit.currentStreak`.
                // We lack `consistencyScore`. Let's assume a default or see if we can get it.
                // Actually, `useHabitCompletion` doesn't seem to pass `habitData` to `HabitCompletionGrid`. 
                // Wait, `HabitCompletionGrid` props definition: `habitStats`. 
                // Let's use `habit.completionRate` as a proxy for consistency if needed, or 1.0. 
                // The prompt asks to show "how much xp they will give". 
                // I will use `habit.completionRate` which is 0-1, as a proxy for consistency score if needed, or just 1.
                // Actually, `calculateXPForCompletion` uses `consistencyScore` in `xp-system.ts`.

                // Let's try to calculate it using the available data.
                // `habit.completionRate` is available.

                const potentialXP = calculateXPForCompletion(
                    mapping.difficulty,
                    habit.daysSinceLastCompletion,
                    habit.currentStreak,
                    habit.completionRate || 0 // Use completion rate as proxy for consistency
                ).totalXP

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
                        estimatedTime={mapping.estimatedTime}
                        potentialXP={potentialXP}
                        isProcessing={processingHabit === habit.habitName}
                        onToggle={() => handleToggle(habit.habitName, selectedDate)}
                    />
                )
            })}
        </div>
    )
}
