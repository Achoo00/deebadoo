import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart2, Calendar } from "lucide-react"
import { WeeklyTrendChart } from "@/components/temporal-grid/weekly-trend-chart"
import { WeeklyNavigation } from "@/components/temporal-grid/weekly-navigation"
import { HeatmapCalendar } from "@/components/heatmap-calendar"
import type { AnalyticsTabProps } from "./types"
import { AnalyticsDashboard } from "@/components/analytics-dashboard"
import type { HabitStats, HabitData, HabitCategoryMapping } from "@/lib/types"
import { useState } from "react"

export function AnalyticsTab({ 
  habitData, 
  habitStats, 
  getCategoryById, 
  addCompletion, 
  removeCompletion,
  selectedWeekFromChart,
  setSelectedWeekFromChart,
  habitMappings = []
}: AnalyticsTabProps) {
  // Ensure habitStats is always an array for the AnalyticsDashboard
  const habitStatsArray = Array.isArray(habitStats) ? habitStats : [habitStats];
  
  // Debug logs
  console.log('AnalyticsTab - habitData:', habitData);
  console.log('AnalyticsTab - habitStats:', habitStatsArray);
  console.log('AnalyticsTab - habitData keys:', Object.keys(habitData || {}).length);
  
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart2 className="h-5 w-5" />
            <span>Habit Analytics</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AnalyticsDashboard 
            habitData={habitData} 
            habitStats={habitStatsArray} 
            getCategoryById={getCategoryById} 
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Weekly Overview</CardTitle>
        </CardHeader>
        <CardContent>
          <WeeklyNavigation
            habitStats={habitStatsArray}
            habitData={habitData}
            habitMappings={habitMappings}
            onToggleCompletion={(habitName, date) => {
              // Check if the habit is already completed on this date
              const isCompleted = habitData[date]?.includes(habitName)
              if (isCompleted) {
                removeCompletion(habitName, date)
              } else {
                addCompletion(habitName, date)
              }
            }}
            selectedWeek={selectedWeekFromChart}
          />
          <HeatmapCalendar
            habitData={habitData}
            habitStats={habitStatsArray}
            onDateSelect={(date) => setSelectedWeekFromChart(date)}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Weekly Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <WeeklyTrendChart
            habitStats={habitStatsArray}
            habitData={habitData}
            habitMappings={habitMappings}
          />
        </CardContent>
      </Card>
    </div>
  )
}
