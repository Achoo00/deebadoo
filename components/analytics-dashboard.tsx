"use client"

import { useState } from "react"
import { useAnalyticsData } from "@/hooks/use-analytics-data"
import { KeyInsights } from "@/components/analytics/key-insights"
import { ChartsSection } from "@/components/analytics/charts-section"
import type { HabitData, HabitStats, Category, HabitCategoryMapping, CategoryXP, HabitXPStats } from "@/lib/types"
import type { PerformancePeriod } from "@/lib/analytics"

interface AnalyticsDashboardProps {
  habitData: HabitData
  habitStats: HabitStats[]
  categories?: Category[]
  categoryXPStats?: CategoryXP[]
  habitXPStats?: HabitXPStats[]
  habitMappings?: HabitCategoryMapping[]
  getCategoryById?: (id: string) => Category | undefined
}

export function AnalyticsDashboard({
  habitData,
  habitStats,
  categories = [],
  categoryXPStats = [],
  habitXPStats = [],
  habitMappings = [],
  getCategoryById,
}: AnalyticsDashboardProps) {
  const [performancePeriod, setPerformancePeriod] = useState<PerformancePeriod>("month")

  const {
    dayOfWeekStats,
    weeklyTrends,
    habitTrends,
    insights,
    expectedVsActual,
    radarChartData,
    xpInsights,
  } = useAnalyticsData({
    habitData,
    habitStats,
    categories,
    categoryXPStats,
    habitMappings,
    performancePeriod,
  })

  return (
    <div className="space-y-6">
      {/* Key Insights */}
      <KeyInsights insights={insights} xpInsights={xpInsights} />

      {/* Charts Section */}
      <ChartsSection
        radarChartData={radarChartData}
        weeklyTrends={weeklyTrends}
        habitTrends={habitTrends}
        dayOfWeekStats={dayOfWeekStats}
        expectedVsActual={expectedVsActual}
        xpInsights={xpInsights}
        insights={insights}
        categories={categories}
        getCategoryById={getCategoryById}
        performancePeriod={performancePeriod}
        onPerformancePeriodChange={setPerformancePeriod}
      />
    </div>
  )
}
