"use client"

import { useMemo, useState } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts"
import { TrendingUp, TrendingDown, Minus } from "lucide-react"
import { getWeekRange, getWeekNumber } from "@/lib/date-utils"
import type { HabitStats, HabitData, HabitCategoryMapping } from "@/lib/types"
import { calculateExpectedCompletions } from "@/lib/habit-analytics"

interface WeeklyTrendChartProps {
  habitStats: HabitStats[]
  habitData: HabitData
  habitMappings: HabitCategoryMapping[]
  onWeekClick?: (weekStart: Date) => void
}

interface WeekData {
  weekStart: string
  weekEnd: string
  weekNumber: number
  completionRate: number
  totalExpected: number
  totalCompleted: number
  date: Date
}

export function WeeklyTrendChart({ habitStats, habitData, habitMappings, onWeekClick }: WeeklyTrendChartProps) {
  const [hoveredWeek, setHoveredWeek] = useState<WeekData | null>(null)

  // Calculate weekly completion rates for the last 12 weeks
  const weeklyData = useMemo(() => {
    const weeks: WeekData[] = []
    const today = new Date()

    // Generate data for the last 12 weeks
    for (let i = 11; i >= 0; i--) {
      const weekStart = new Date(today)
      weekStart.setDate(today.getDate() - i * 7 - today.getDay()) // Start from Sunday
      weekStart.setHours(0, 0, 0, 0)

      const weekEnd = new Date(weekStart)
      weekEnd.setDate(weekStart.getDate() + 6)

      const weekRange = getWeekRange(weekStart)
      const days = []

      // Get all days in the week
      for (let d = 0; d < 7; d++) {
        const day = new Date(weekStart)
        day.setDate(weekStart.getDate() + d)
        days.push(day.toISOString().split("T")[0])
      }

      // Calculate expected completions for the week based on frequency
      let totalExpected = 0
      habitStats.forEach((stat) => {
        const mapping = habitMappings?.find((m) => m.habitName === stat.habitName)
        if (mapping?.frequency) {
          totalExpected += calculateExpectedCompletions(mapping.frequency, days.length)
        } else {
          totalExpected += days.length // Default to every day
        }
      })

      // Calculate total actual completions
      let totalCompleted = 0
      days.forEach((dayString) => {
        const completedHabitsForDay = habitData[dayString] || []
        // Only count habits that are currently tracked (in habitStats)
        const relevantCompletions = completedHabitsForDay.filter((habitName) => 
          habitStats.some((stat) => stat.habitName === habitName)
        )
        totalCompleted += relevantCompletions.length
      })

      const completionRate = totalExpected > 0 ? (totalCompleted / totalExpected) * 100 : 0

      weeks.push({
        weekStart: weekStart.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        weekEnd: weekEnd.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        weekNumber: getWeekNumber(weekStart),
        completionRate: Math.round(completionRate * 10) / 10,
        totalExpected,
        totalCompleted,
        date: weekStart,
      })
    }

    return weeks
  }, [habitStats, habitData, habitMappings])

  // Calculate trend
  const trend = useMemo(() => {
    if (weeklyData.length < 2) return { direction: "stable", percentage: 0 }

    const recentWeeks = weeklyData.slice(-4)
    const olderWeeks = weeklyData.slice(-8, -4)

    const recentAvg = recentWeeks.reduce((sum, w) => sum + w.completionRate, 0) / recentWeeks.length
    const olderAvg = olderWeeks.reduce((sum, w) => sum + w.completionRate, 0) / olderWeeks.length

    const diff = recentAvg - olderAvg

    return {
      direction: diff > 2 ? "improving" : diff < -2 ? "declining" : "stable",
      percentage: Math.abs(diff),
    }
  }, [weeklyData])

  const averageRate = useMemo(() => {
    return weeklyData.reduce((sum, w) => sum + w.completionRate, 0) / weeklyData.length
  }, [weeklyData])

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as WeekData
      return (
        <div className="bg-card border border-primary/20 p-3 rounded-lg shadow-lg">
          <p className="font-medium text-primary">
            {data.weekStart} - {data.weekEnd}
          </p>
          <p className="text-sm text-muted-foreground">Week {data.weekNumber}</p>
          <p className="text-lg font-bold mt-1">{data.completionRate}%</p>
          <p className="text-xs text-muted-foreground">
            {data.totalCompleted}/{data.totalExpected} tasks completed
          </p>
          <p className="text-xs text-primary mt-1">Click to navigate to this week</p>
        </div>
      )
    }
    return null
  }

  const handleChartClick = (data: any) => {
    if (data && data.activePayload && data.activePayload[0]) {
      const weekData = data.activePayload[0].payload as WeekData
      onWeekClick?.(weekData.date)
    }
  }

  return (
    <Card className="cyberpunk-card">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="futuristic-font text-primary flex items-center gap-2">
              {trend.direction === "improving" ? (
                <TrendingUp className="h-5 w-5 text-green-500" />
              ) : trend.direction === "declining" ? (
                <TrendingDown className="h-5 w-5 text-red-500" />
              ) : (
                <Minus className="h-5 w-5 text-muted-foreground" />
              )}
              Weekly Completion Rate Trend
            </CardTitle>
            <CardDescription>
              {trend.direction === "improving" && `Improving by ${trend.percentage.toFixed(1)}% over last 4 weeks`}
              {trend.direction === "declining" && `Declining by ${trend.percentage.toFixed(1)}% over last 4 weeks`}
              {trend.direction === "stable" && "Stable performance over last 4 weeks"}
            </CardDescription>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-primary">{averageRate.toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground terminal-font">12-week average</div>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart
            data={weeklyData}
            onClick={handleChartClick}
            onMouseMove={(e: any) => {
              if (e && e.activePayload && e.activePayload[0]) {
                setHoveredWeek(e.activePayload[0].payload)
              }
            }}
            onMouseLeave={() => setHoveredWeek(null)}
          >
            <CartesianGrid strokeDasharray="3 3" stroke="rgba(0, 255, 255, 0.1)" />
            <XAxis dataKey="weekStart" stroke="rgba(0, 255, 255, 0.5)" style={{ fontSize: "12px" }} />
            <YAxis
              domain={[0, 100]}
              stroke="rgba(0, 255, 255, 0.5)"
              style={{ fontSize: "12px" }}
              label={{
                value: "Completion %",
                angle: -90,
                position: "insideLeft",
                style: { fill: "rgba(0, 255, 255, 0.7)" },
              }}
            />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine
              y={averageRate}
              stroke="rgba(255, 0, 255, 0.5)"
              strokeDasharray="5 5"
              label={{ value: "Average", position: "right", fill: "rgba(255, 0, 255, 0.7)" }}
            />
            <Line
              type="monotone"
              dataKey="completionRate"
              stroke="rgb(0, 255, 255)"
              strokeWidth={3}
              dot={{
                fill: "rgb(0, 255, 255)",
                strokeWidth: 2,
                r: 5,
                cursor: "pointer",
              }}
              activeDot={{
                r: 8,
                fill: "rgb(255, 0, 255)",
                stroke: "rgb(0, 255, 255)",
                strokeWidth: 2,
                cursor: "pointer",
              }}
            />
          </LineChart>
        </ResponsiveContainer>

        <div className="mt-4 text-xs text-muted-foreground terminal-font text-center">
          Click on any data point to navigate to that week in the temporal grid
        </div>
      </CardContent>
    </Card>
  )
}
