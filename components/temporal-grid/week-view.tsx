"use client"
import { useState, useEffect } from "react"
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
  const [isExpanded, setIsExpanded] = useState(false)

  // Debug logs
  useEffect(() => {
    console.group('[WeekView] Debug Info')
    console.log('Days:', days)
    console.log('Habit Stats:', habitStats)
    console.log('Habit Data:', habitData)
    console.log('Habit Mappings:', habitMappings)
    console.groupEnd()
  }, [days, habitStats, habitData, habitMappings])
  const getDayHabits = (dateString: string) => {
    console.log(`[WeekView] Getting habits for ${dateString}:`, {
      habitStats,
      dateHabits: habitData[dateString] || []
    })
    return habitStats
  }

  const isHabitCompleted = (habitName: string, dateString: string) => {
    const completed = habitData[dateString]?.includes(habitName) || false
    console.log(`[WeekView] Checking if '${habitName}' is completed on ${dateString}:`, completed)
    return completed
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button variant="outline" size="sm" onClick={() => setIsExpanded(!isExpanded)}>
          {isExpanded ? "Collapse All" : "Expand All"}
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-4">
      {days.map((day) => {
        const dayHabits = getDayHabits(day.dateString)
        const completedCount = dayHabits.filter((habit) => isHabitCompleted(habit.habitName, day.dateString)).length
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
              {(isExpanded ? dayHabits : dayHabits.slice(0, 3)).map((habit) => {
                const isCompleted = isHabitCompleted(habit.habitName, day.dateString)
                return (
                  <Button
                    key={habit.habitName}
                    variant="ghost"
                    size="sm"
                    className={`w-full justify-start text-xs p-1 h-auto ${
                      isCompleted ? "text-primary" : "text-muted-foreground"
                    }`}
                    onClick={(e) => {
                      e.stopPropagation()
                      onToggleCompletion(habit.habitName, day.dateString)
                    }}
                  >
                    {isCompleted ? (
                      <CheckCircle2 className="h-3 w-3 mr-1 text-primary" />
                    ) : (
                      <Circle className="h-3 w-3 mr-1" />
                    )}
                    <span className="truncate">{habit.habitName}</span>
                  </Button>
                )
              })}
              {!isExpanded && dayHabits.length > 3 && (
                <div className="text-xs text-muted-foreground text-center">+{dayHabits.length - 3} more</div>
              )}
            </CardContent>
          </Card>
        )
      })}
      </div>
    </div>
  )
}
