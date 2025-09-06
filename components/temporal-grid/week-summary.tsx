"use client"

import React from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { TrendingUp, TrendingDown, Minus, Target, Zap } from "lucide-react"
import type { DayInfo } from "@/lib/date-utils"
import type { HabitStats, HabitData, HabitCategoryMapping } from "@/lib/types"

interface WeekSummaryProps {
  days: DayInfo[]
  habitStats: HabitStats[]
  habitData: HabitData
  habitMappings: HabitCategoryMapping[]
}

export function WeekSummary({ days, habitStats, habitData, habitMappings }: WeekSummaryProps) {
  // Calculate week statistics
  const weekStats = React.useMemo(() => {
    let totalExpected = 0
    let totalCompleted = 0
    const dailyStats: { [key: string]: { expected: number; completed: number } } = {}

    days.forEach((day) => {
      const dayHabits = habitStats.filter((habit) => {
        const mapping = habitMappings.find((m) => m.habitName === habit.name)
        if (!mapping?.tags) return false

        const tags = mapping.tags
        const dayOfWeek = day.date.getDay()

        if (tags.includes("daily")) return true
        if (tags.includes("weekly") && dayOfWeek === 0) return true
        if (tags.includes("monthly") && day.date.getDate() === 1) return true
        if (tags.includes("2x/week") && (dayOfWeek === 1 || dayOfWeek === 4)) return true
        if (tags.includes("3x/week") && (dayOfWeek === 1 || dayOfWeek === 3 || dayOfWeek === 5)) return true
        if (tags.includes("4x/week") && (dayOfWeek === 1 || dayOfWeek === 2 || dayOfWeek === 4 || dayOfWeek === 5))
          return true

        return false
      })

      const completedHabits = dayHabits.filter((habit) => habitData[day.dateString]?.includes(habit.name))

      dailyStats[day.dateString] = {
        expected: dayHabits.length,
        completed: completedHabits.length,
      }

      totalExpected += dayHabits.length
      totalCompleted += completedHabits.length
    })

    const completionRate = totalExpected > 0 ? (totalCompleted / totalExpected) * 100 : 0

    return {
      totalExpected,
      totalCompleted,
      completionRate,
      dailyStats,
    }
  }, [days, habitStats, habitData, habitMappings])

  // Calculate streak (consecutive days with 100% completion)
  const currentStreak = React.useMemo(() => {
    let streak = 0
    for (let i = days.length - 1; i >= 0; i--) {
      const day = days[i]
      const stats = weekStats.dailyStats[day.dateString]
      if (stats.expected > 0 && stats.completed === stats.expected) {
        streak++
      } else {
        break
      }
    }
    return streak
  }, [days, weekStats])

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <Card className="cyberpunk-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm futuristic-font text-primary flex items-center">
            <Target className="h-4 w-4 mr-2" />
            Completion Rate
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold mb-2">{weekStats.completionRate.toFixed(1)}%</div>
          <Progress value={weekStats.completionRate} className="h-2" />
          <div className="text-xs text-muted-foreground mt-1 terminal-font">
            {weekStats.totalCompleted}/{weekStats.totalExpected} tasks
          </div>
        </CardContent>
      </Card>

      <Card className="cyberpunk-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm futuristic-font text-primary flex items-center">
            <Zap className="h-4 w-4 mr-2" />
            Current Streak
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-2xl font-bold mb-2">{currentStreak}</div>
          <div className="text-xs text-muted-foreground terminal-font">
            {currentStreak === 1 ? "day" : "days"} perfect
          </div>
        </CardContent>
      </Card>

      <Card className="cyberpunk-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm futuristic-font text-primary">Best Day</CardTitle>
        </CardHeader>
        <CardContent>
          {(() => {
            const bestDay = days.reduce((best, day) => {
              const stats = weekStats.dailyStats[day.dateString]
              const bestStats = weekStats.dailyStats[best.dateString]
              const dayRate = stats.expected > 0 ? stats.completed / stats.expected : 0
              const bestRate = bestStats.expected > 0 ? bestStats.completed / bestStats.expected : 0
              return dayRate > bestRate ? day : best
            })
            const bestStats = weekStats.dailyStats[bestDay.dateString]
            const bestRate = bestStats.expected > 0 ? (bestStats.completed / bestStats.expected) * 100 : 0

            return (
              <>
                <div className="text-lg font-bold">
                  {bestDay.date.toLocaleDateString("en-US", { weekday: "short" })}
                </div>
                <div className="text-xs text-muted-foreground terminal-font">{bestRate.toFixed(0)}% completion</div>
              </>
            )
          })()}
        </CardContent>
      </Card>

      <Card className="cyberpunk-card">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm futuristic-font text-primary">Week Trend</CardTitle>
        </CardHeader>
        <CardContent>
          {(() => {
            const firstHalf = days.slice(0, 3)
            const secondHalf = days.slice(4, 7)

            const firstHalfRate =
              firstHalf.reduce((sum, day) => {
                const stats = weekStats.dailyStats[day.dateString]
                return sum + (stats.expected > 0 ? stats.completed / stats.expected : 0)
              }, 0) / firstHalf.length

            const secondHalfRate =
              secondHalf.reduce((sum, day) => {
                const stats = weekStats.dailyStats[day.dateString]
                return sum + (stats.expected > 0 ? stats.completed / stats.expected : 0)
              }, 0) / secondHalf.length

            const trend = secondHalfRate - firstHalfRate

            return (
              <div className="flex items-center">
                {trend > 0.05 ? (
                  <>
                    <TrendingUp className="h-5 w-5 text-primary mr-2" />
                    <span className="text-primary">Improving</span>
                  </>
                ) : trend < -0.05 ? (
                  <>
                    <TrendingDown className="h-5 w-5 text-destructive mr-2" />
                    <span className="text-destructive">Declining</span>
                  </>
                ) : (
                  <>
                    <Minus className="h-5 w-5 text-muted-foreground mr-2" />
                    <span className="text-muted-foreground">Stable</span>
                  </>
                )}
              </div>
            )
          })()}
        </CardContent>
      </Card>
    </div>
  )
}
