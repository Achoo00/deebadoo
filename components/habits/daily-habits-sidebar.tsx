import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CheckCircle2, Circle, ListTodo } from "lucide-react"
import { cn } from "@/lib/utils"
import type { HabitData, HabitCategoryMapping } from "@/lib/types"
import { getTodayDateKey } from "@/lib/date-utils"

interface DailyHabitsSidebarProps {
    habitData: HabitData
    habitMappings: HabitCategoryMapping[]
    date?: string // YYYY-MM-DD
}

export function DailyHabitsSidebar({
    habitData,
    habitMappings,
    date
}: DailyHabitsSidebarProps) {
    // Use the provided date or default to today's date key
    const targetDate = date || getTodayDateKey()
    // Specific habits to track
    const SPECIFIC_HABITS = [
        "floss",
        "skincare",
        "no pawns",
        "stretch",
        "chatgpt french practice"
    ]

    // Filter habits that match the criteria
    const dailyHabits = habitMappings.filter(mapping => {
        const name = mapping.habitName.toLowerCase()
        const isSpecific = SPECIFIC_HABITS.includes(name)
        const isDaily = mapping.tags.includes('daily') || mapping.tags.some(t => t.toLowerCase() === 'daily')

        return isSpecific || isDaily
    })

    // Get completion status for today
    const completedHabits = habitData[targetDate] || []

    const habitsStatus = dailyHabits.map(habit => ({
        name: habit.habitName,
        isCompleted: completedHabits.includes(habit.habitName)
    }))

    const completedCount = habitsStatus.filter(h => h.isCompleted).length
    const totalCount = habitsStatus.length

    if (totalCount === 0) return null

    return (
        <Card>
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <CardTitle className="flex items-center gap-2 text-base font-medium">
                        <ListTodo className="h-4 w-4" />
                        <span>Daily Focus</span>
                    </CardTitle>
                    <span className="text-xs text-muted-foreground">
                        {completedCount}/{totalCount} Done
                    </span>
                </div>
            </CardHeader>
            <CardContent>
                <div className="space-y-3">
                    {habitsStatus.map((habit) => (
                        <div
                            key={habit.name}
                            className={cn(
                                "flex items-center gap-3 text-sm transition-colors",
                                habit.isCompleted ? "text-muted-foreground" : "text-foreground"
                            )}
                        >
                            {habit.isCompleted ? (
                                <CheckCircle2 className="h-4 w-4 text-green-500" />
                            ) : (
                                <Circle className="h-4 w-4 text-muted-foreground" />
                            )}
                            <span className={cn(habit.isCompleted && "line-through")}>
                                {habit.name}
                            </span>
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
