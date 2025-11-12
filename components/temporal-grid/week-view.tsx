"use client"
import React, { useState, useMemo, useCallback, memo } from "react"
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

  // Memoize the habit completion check
  const isHabitCompleted = useCallback((habitName: string, dateString: string) => {
    return habitData[dateString]?.includes(habitName) || false
  }, [habitData])

  // Memoize the day habits to prevent recalculation on every render
  const dayHabitsMap = useMemo(() => {
    const map = new Map<string, typeof habitStats>()
    days.forEach(day => {
      map.set(day.dateString, habitStats)
    })
    return map
  }, [days, habitStats])

  // Memoize the day cards to prevent unnecessary re-renders
  const dayCards = useMemo(() => {
    return days.map((day) => {
      const dayHabits = dayHabitsMap.get(day.dateString) || []
      const completedCount = dayHabits.filter(habit => 
        isHabitCompleted(habit.habitName, day.dateString)
      ).length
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
              <div className={`text-lg ${day.isToday ? "text-primary" : ""}`}>
                {format(day.date, "d")}
              </div>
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
              const completed = isHabitCompleted(habit.habitName, day.dateString)
              return (
                <HabitButton
                  key={`${habit.habitName}-${day.dateString}`}
                  habitName={habit.habitName}
                  completed={completed}
                  onToggle={() => onToggleCompletion(habit.habitName, day.dateString)}
                />
              )
            })}
          </CardContent>
        </Card>
      )
    })
  }, [days, dayHabitsMap, isExpanded, isHabitCompleted, onSelectDate, onToggleCompletion])

  return (
    <div>
      <div className="flex justify-end mb-4">
        <Button variant="outline" size="sm" onClick={() => setIsExpanded(!isExpanded)}>
          {isExpanded ? "Collapse All" : "Expand All"}
        </Button>
      </div>
      <div className="grid grid-cols-7 gap-4">
        {dayCards}
      </div>
    </div>
  )
}

// Memoized HabitButton component to prevent unnecessary re-renders
const HabitButton = React.memo(({ 
  habitName, 
  completed, 
  onToggle 
}: { 
  habitName: string; 
  completed: boolean; 
  onToggle: () => void 
}) => {
  return (
    <Button
      variant="ghost"
      size="sm"
      className={`w-full justify-start text-xs p-1 h-auto ${
        completed ? "text-primary" : "text-muted-foreground"
      }`}
      onClick={(e) => {
        e.stopPropagation()
        onToggle()
      }}
    >
      {completed ? (
        <CheckCircle2 className="h-4 w-4 mr-2 text-primary" />
      ) : (
        <Circle className="h-4 w-4 mr-2 text-muted-foreground" />
      )}
      <span className="truncate">{habitName}</span>
    </Button>
  )
})
HabitButton.displayName = 'HabitButton'