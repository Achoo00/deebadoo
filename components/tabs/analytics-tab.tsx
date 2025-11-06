import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { BarChart2 } from "lucide-react"
import { WeeklyTrendChart } from "@/components/temporal-grid/weekly-trend-chart"
import type { AnalyticsTabProps } from "./types"
import { AnalyticsDashboard } from "@/components/analytics-dashboard"
import type { HabitStats } from "@/lib/types"

export function AnalyticsTab({ habitData, habitStats, getCategoryById }: AnalyticsTabProps) {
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
          <CardTitle>Weekly Trends</CardTitle>
        </CardHeader>
        <CardContent>
          <WeeklyTrendChart
            habitStats={habitStatsArray}
            habitData={habitData}
            habitMappings={[]}
          />
        </CardContent>
      </Card>
    </div>
  )
}
