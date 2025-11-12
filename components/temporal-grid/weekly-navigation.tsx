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

  // Debug logs
  useEffect(() => {
    console.group('[WeeklyNavigation] Debug Info')
    console.log('Incoming habitStats:', habitStats)
    console.log('Incoming habitData:', habitData)
    console.log('Incoming habitMappings:', habitMappings)
    console.log('Current week:', currentWeek)
    console.log('Selected week from props:', selectedWeek)
    console.groupEnd()
  }, [habitStats, habitData, habitMappings, currentWeek, selectedWeek])

  useEffect(() => {
    if (selectedWeek) {
      setCurrentWeek(selectedWeek)
    }
  }, [selectedWeek])

  const weekRange = getWeekRange(currentWeek)
  const days = getDaysInWeek(weekRange.start)
  
  // Log week range and days
  console.log('[WeeklyNavigation] Week range:', weekRange)
  console.log('[WeeklyNavigation] Days in week:', days)
  
  // Log habit data for the current week
  const weekHabitData = days.reduce((acc, day) => {
    if (habitData[day.dateString]) {
      acc[day.dateString] = habitData[day.dateString]
    }
    return acc
  }, {} as HabitData)
  
  console.log('[WeeklyNavigation] Habit data for current week:', weekHabitData)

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
