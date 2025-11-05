// Analytics feature types
export interface AnalyticsData {
  completionRate: number
  totalCompletions: number
  categoryBreakdown: Record<string, number>
  weeklyTrend: number[]
}

export interface WeeklyStats {
  weekStart: string
  weekEnd: string
  completionRate: number
  totalHabits: number
  completedHabits: number
}
