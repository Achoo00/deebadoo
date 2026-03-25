import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import { CheckCircle2, Circle, ListTodo, Zap, ArrowUp, ArrowDown, Minus, Clock } from "lucide-react"
import { cn } from "@/lib/utils"
import type { HabitData, HabitCategoryMapping, HabitStats } from "@/lib/types"
import { getTodayDateKey, formatDateKey } from "@/lib/date-utils"
import { subDays, differenceInDays, parseISO, isValid } from "date-fns"
import { calculateXPForCompletion, calculateStreakForHabit } from "@/lib/xp-system"

interface DailyHabitsSidebarProps {
    habitData: HabitData
    habitMappings: HabitCategoryMapping[]
    habitStats?: HabitStats[]
    date?: string // YYYY-MM-DD
}

export function DailyHabitsSidebar({
    habitData,
    habitMappings,
    habitStats = [],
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
        isCompleted: completedHabits.includes(habit.habitName),
        estimatedTime: habit.estimatedTime
    }))

    const completedCount = habitsStatus.filter(h => h.isCompleted).length
    const totalCount = habitsStatus.length
    
    const totalEstimatedTime = habitsStatus.reduce((total, h) => total + (h.estimatedTime || 0), 0)
    const completedEstimatedTime = habitsStatus.filter(h => h.isCompleted).reduce((total, h) => total + (h.estimatedTime || 0), 0)

    // Calculate XP for today
    const todayKey = getTodayDateKey()
    const yesterdayKey = formatDateKey(subDays(new Date(), 1))

    const getXPForDate = (dateKey: string) => {
        const completions = habitData[dateKey] || []
        let totalXP = 0

        completions.forEach(habitName => {
            const mapping = habitMappings.find(m => m.habitName === habitName)
            if (!mapping) return

            const stats = habitStats.find(s => s.habitName === habitName)

            // 1. Streak Calculation
            const fullStreak = calculateStreakForHabit(habitName, habitData).current
            let streakForCalc = fullStreak

            // Adjust streak for yesterday if needed
            const isCompletedToday = (habitData[todayKey] || []).includes(habitName)
            if (dateKey === yesterdayKey && isCompletedToday && fullStreak > 0) {
                streakForCalc = Math.max(1, fullStreak - 1)
            }

            // 2. Consistency Calculation (Sync with Grid)
            const consistency = stats?.completionRate || 1.0

            // 3. Days Since Last Completion
            let daysSinceLast = 1

            const completionDates = Object.keys(habitData)
                .filter(d => habitData[d].includes(habitName))
                .sort((a, b) => b.localeCompare(a))

            // Find the first completion date strictly BEFORE dateKey
            const previousDateStr = completionDates.find(d => d < dateKey)

            if (previousDateStr) {
                const targetDateObj = parseISO(dateKey)
                const previousDateObj = parseISO(previousDateStr)
                if (isValid(targetDateObj) && isValid(previousDateObj)) {
                    daysSinceLast = differenceInDays(targetDateObj, previousDateObj)
                }
            }

            daysSinceLast = Math.max(1, daysSinceLast)

            const xp = calculateXPForCompletion(
                mapping.difficulty,
                daysSinceLast,
                streakForCalc,
                consistency
            ).totalXP

            totalXP += xp
        })
        return totalXP
    }

    const xpToday = getXPForDate(todayKey)
    const xpYesterday = getXPForDate(yesterdayKey)
    const habitsYesterdayCount = (habitData[yesterdayKey] || []).length

    if (totalCount === 0) return null

    return (
        <Card>
            <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                    <div className="space-y-1">
                        <CardTitle className="flex items-center gap-2 text-base font-medium">
                            <ListTodo className="h-4 w-4" />
                            <span>Daily Focus</span>
                        </CardTitle>
                        <div className="flex items-center gap-2 text-xs">
                            <div className="flex items-center gap-1 font-medium text-foreground">
                                <Zap className="h-3 w-3 text-yellow-500" />
                                {xpToday} XP
                                {xpToday > xpYesterday ? (
                                    <ArrowUp className="h-3 w-3 text-green-500" />
                                ) : xpToday < xpYesterday ? (
                                    <ArrowDown className="h-3 w-3 text-red-500" />
                                ) : (
                                    <Minus className="h-3 w-3 text-muted-foreground" />
                                )}
                            </div>
                            <span className="text-muted-foreground/50">|</span>
                            {totalEstimatedTime > 0 && (
                                <>
                                    <div className="flex items-center gap-1 font-medium text-cyan-500/80">
                                        <Clock className="h-3 w-3" />
                                        {completedEstimatedTime}/{totalEstimatedTime}m
                                    </div>
                                    <span className="text-muted-foreground/50">|</span>
                                </>
                            )}
                            <span className="text-muted-foreground/70">
                                Yest: {habitsYesterdayCount}
                            </span>
                        </div>
                    </div>
                    <span className="text-xs text-muted-foreground self-start mt-1">
                        {completedCount}/{totalCount} Done
                    </span>
                </div>
            </CardHeader>
            {/* Red-to-green progress bar */}
            {(() => {
                const pct = totalCount > 0 ? (completedCount / totalCount) * 100 : 0
                const hue = Math.round((pct / 100) * 120) // 0 = red, 120 = green
                return (
                    <div className="w-full h-1.5 bg-muted/60" title={`${Math.round(pct)}% complete`}>
                        <div
                            className="h-1.5 transition-all duration-500 ease-in-out"
                            style={{ width: `${pct}%`, backgroundColor: `hsl(${hue}, 80%, 45%)` }}
                        />
                    </div>
                )
            })()}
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
                                <CheckCircle2 className="h-4 w-4 text-green-500 flex-shrink-0" />
                            ) : (
                                <Circle className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                            )}
                            <span className={cn("flex-1", habit.isCompleted && "line-through")}>
                                {habit.name}
                            </span>
                            {habit.estimatedTime && (
                                <span className="text-xs text-muted-foreground/80 flex-shrink-0">
                                    {habit.estimatedTime}m
                                </span>
                            )}
                        </div>
                    ))}
                </div>
            </CardContent>
        </Card>
    )
}
