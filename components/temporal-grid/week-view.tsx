"use client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, Circle } from "lucide-react"
import { format } from "date-fns"
import type { DayInfo } from "@/lib/date-utils"
import type { HabitStats, HabitData, HabitCategoryMapping } from "@/lib/types"

interface WeekViewProps {
  days: DayInfo[]
  habitStats: HabitStats[]
  habitData: HabitData
  habitMappings: HabitCategoryMapping[]
  onToggleCompletion: (habitName: string, date: string) => void
  onSelectDate?: (date: Date) => void
}

export function WeekView({
  days,
  habitStats,
  habitData,
  habitMappings,
  onToggleCompletion,
  onSelectDate,
}: WeekViewProps) {
  const getDayHabits = (dateString: string) => {
    return habitStats.filter((habit) => {
      const mapping = habitMappings.find((m) => m.habitName === habit.name)
      if (!mapping?.tags) return false

      // Check if habit should appear on this day based on tags
      const tags = mapping.tags
      const dayOfWeek = new Date(dateString).getDay()

      if (tags.includes("daily")) return true
      if (tags.includes("weekly") && dayOfWeek === 0) return true // Sunday
      if (tags.includes("monthly") && new Date(dateString).getDate() === 1) return true
      if (tags.includes("2x/week") && (dayOfWeek === 1 || dayOfWeek === 4)) return true // Mon, Thu
      if (tags.includes("3x/week") && (dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5)) return true // Mon, Wed, Fri
      if (tags.includes("4x/week") && (dayOfWeek === 1 || dayOfWeek === 2 || dayOfWeek === 4 || dayOfWeek === 5))
        return true // Mon, Tue, Thu, Fri

      return false
    })
  }

  const isHabitCompleted = (habitName: string, dateString: string) => {
    return habitData[dateString]?.includes(habitName) || false
  }

  return (
    <div className="grid grid-cols-7 gap-4">
      {days.map((day) => {
        const dayHabits = getDayHabits(day.dateString)
        const completedCount = dayHabits.filter((habit) => isHabitCompleted(habit.name, day.dateString)).length
        const totalCount = dayHabits.length
        const completionRate = totalCount > 0 ? (completedCount / totalCount) * 100 : 0

        return (
          <Card
            key={day.dateString}
            className={`cyberpunk-card cursor-pointer transition-all hover:scale-105 ${
              day.isToday ? "ring-2 ring-primary" : ""
            }`}
            onClick={() => onSelectDate?.(day.date)}
          >
            <CardHeader className="pb-2">
              <CardTitle className="text-sm futuristic-font text-center">
                <div className="text-xs text-muted-foreground">{format(day.date, "EEE")}</div>
                <div className={`text-lg ${day.isToday ? "text-primary" : ""}`}>{format(day.date, "d")}</div>
              </CardTitle>
              {totalCount > 0 && (
                <Badge
                  variant={completionRate === 100 ? "default" : "secondary"}
                  className="text-xs terminal-font mx-auto"
                >
                  {completedCount}/{totalCount}
                </Badge>
              )}
            </CardHeader>
            <CardContent className="pt-0 space-y-1">
              {dayHabits.slice(0, 3).map((habit) => {
                const isCompleted = isHabitCompleted(habit.name, day.dateString)
                return (
                  <Button
                    key={habit.name}
                    variant="ghost"
                    size="sm"
                    className={`w-full justify-start text-xs p-1 h-auto ${
                      isCompleted ? "text-primary" : "text-muted-foreground"
                    }`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleCompletion(habit.name, day.dateString)
                    }}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="h-3 w-3 mr-1 text-primary" />
                    ) : (
                      <Circle className="h-3 w-3 mr-1" />
                    )}
                    <span className="truncate">{habit.name}</span>
                  </Button>
                )
              })}
              {dayHabits.length > 3 && (
                <div className="text-xs text-muted-foreground text-center">+{dayHabits.length - 3} more</div>
              )}
            </CardContent>
          </Card>
        )
      })}
    </div>
  )
}
