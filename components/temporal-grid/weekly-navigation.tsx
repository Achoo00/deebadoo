"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { WeekSelector } from "./week-selector"
import { WeekView } from "./week-view"
import { WeekSummary } from "./week-summary"
import { getWeekRange, getDaysInWeek, getCurrentWeekStart } from "@/lib/date-utils"
import type { HabitStats, HabitData, HabitCategoryMapping } from "@/lib/types"

interface WeeklyNavigationProps {
  habitStats: HabitStats[]
  habitData: HabitData
  habitMappings: HabitCategoryMapping[]
  onToggleCompletion: (habitName: string, date: string) => void
  selectedWeek?: Date | null
}

export function WeeklyNavigation({
  habitStats,
  habitData,
  habitMappings,
  onToggleCompletion,
  selectedWeek,
}: WeeklyNavigationProps) {
  const [currentWeek, setCurrentWeek] = useState(getCurrentWeekStart())
  const [selectedDate, setSelectedDate] = useState<Date | null>(null)

  useEffect(() => {
    if (selectedWeek) {
      setCurrentWeek(selectedWeek)
    }
  }, [selectedWeek])

  const weekRange = getWeekRange(currentWeek)
  const days = getDaysInWeek(weekRange.start)

  return (
    <div className="space-y-6">
      <Card className="cyberpunk-card">
        <CardHeader>
          <CardTitle className="futuristic-font text-primary">Weekly Temporal Grid</CardTitle>
        </CardHeader>
        <CardContent>
          <WeekSelector currentWeek={currentWeek} onWeekChange={setCurrentWeek} />

          <WeekSummary days={days} habitStats={habitStats} habitData={habitData} habitMappings={habitMappings} />

          <WeekView
            days={days}
            habitStats={habitStats}
            habitData={habitData}
            habitMappings={habitMappings}
            onToggleCompletion={onToggleCompletion}
            onSelectDate={setSelectedDate}
          />
        </CardContent>
      </Card>
    </div>
  )
}
