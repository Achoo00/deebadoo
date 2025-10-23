"use client"
import { useMemo, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, Circle, Zap } from "lucide-react"
import type { HabitStats, HabitData, HabitCategoryMapping } from "@/lib/types"

interface DailyHabitsSidebarProps {
  habitStats: HabitStats[]
  habitData: HabitData
  habitMappings: HabitCategoryMapping[]
}

export function DailyHabitsSidebar({ habitStats, habitData, habitMappings }: DailyHabitsSidebarProps) {
  useEffect(() => {
    const today = new Date().toISOString().split("T")[0]
    const todaysCompletions = habitData[today] || []
    console.log("[v0] DailyHabitsSidebar props changed")
    console.log("[v0] - today:", today)
    console.log("[v0] - habitData keys:", Object.keys(habitData))
    console.log("[v0] - habitData:", habitData)
    console.log("[v0] - todaysCompletions:", todaysCompletions)
    console.log("[v0] - habitMappings:", habitMappings)
  }, [habitData, habitMappings])

  const { dailyHabits, completedHabits, outstandingHabits, completionRate } = useMemo(() => {
    const today = new Date().toISOString().split("T")[0]
    const todaysCompletions = habitData[today] || []

    console.log("[v0] DailyHabitsSidebar recalculating - today:", today, "completions:", todaysCompletions)

    // Filter habits that are tagged as "Daily"
    const daily = habitStats.filter((habit) => {
      const mapping = habitMappings.find((m) => m.habitName === habit.habitName)
      return mapping?.tags?.includes("daily") || mapping?.tags?.includes("Daily")
    })

    // Separate completed and outstanding habits
    const completed = daily.filter((habit) => todaysCompletions.includes(habit.habitName))
    const outstanding = daily.filter((habit) => !todaysCompletions.includes(habit.habitName))

    const rate = daily.length > 0 ? Math.round((completed.length / daily.length) * 100) : 0

    console.log(
      "[v0] DailyHabitsSidebar calculated - daily:",
      daily.length,
      "completed:",
      completed.length,
      "outstanding:",
      outstanding.length,
    )

    return {
      dailyHabits: daily,
      completedHabits: completed,
      outstandingHabits: outstanding,
      completionRate: rate,
    }
  }, [habitStats, habitData, habitMappings]) // Add all dependencies to ensure recalculation on changes

  return (
    <Card className="cyberpunk-card h-fit">
      <CardHeader className="pb-3">
        <CardTitle className="futuristic-font text-primary text-sm flex items-center gap-2">
          <Zap className="h-4 w-4" />
          Daily Neural Tasks
        </CardTitle>
        <div className="flex items-center gap-2">
          <Badge variant={completionRate === 100 ? "default" : "secondary"} className="terminal-font text-xs">
            {completionRate}% Complete
          </Badge>
          <span className="text-xs text-muted-foreground terminal-font">
            {completedHabits.length}/{dailyHabits.length}
          </span>
        </div>
      </CardHeader>

      <CardContent className="space-y-2">
        {dailyHabits.length === 0 ? (
          <div className="text-center py-4">
            <p className="text-sm text-muted-foreground terminal-font">No daily habits configured</p>
          </div>
        ) : (
          <>
            {/* Outstanding Habits */}
            {outstandingHabits.length > 0 && (
              <div className="space-y-1">
                <h4 className="text-xs font-medium text-muted-foreground terminal-font uppercase tracking-wide">
                  Outstanding
                </h4>
                {outstandingHabits.map((habit) => (
                  <div
                    key={habit.habitName}
                    className="flex items-center gap-2 p-2 rounded-md bg-card/30 border border-border/50 hover:border-primary/30 transition-colors"
                  >
                    <Circle className="h-3 w-3 text-muted-foreground flex-shrink-0" />
                    <span className="text-sm terminal-font text-foreground truncate">{habit.habitName}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Completed Habits */}
            {completedHabits.length > 0 && (
              <div className="space-y-1">
                <h4 className="text-xs font-medium text-muted-foreground terminal-font uppercase tracking-wide">
                  Completed
                </h4>
                {completedHabits.map((habit) => (
                  <div
                    key={habit.habitName}
                    className="flex items-center gap-2 p-2 rounded-md bg-primary/10 border border-primary/20"
                  >
                    <CheckCircle2 className="h-3 w-3 text-primary flex-shrink-0" />
                    <span className="text-sm terminal-font text-primary/80 truncate">{habit.habitName}</span>
                  </div>
                ))}
              </div>
            )}

            {/* All Complete Message */}
            {outstandingHabits.length === 0 && completedHabits.length > 0 && (
              <div className="text-center py-2 mt-3 border-t border-primary/20">
                <div className="flex items-center justify-center gap-2 text-primary">
                  <CheckCircle2 className="h-4 w-4" />
                  <span className="text-sm terminal-font font-medium">All Daily Tasks Complete</span>
                </div>
                <p className="text-xs text-primary/60 terminal-font mt-1">Neural pathways optimized</p>
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
