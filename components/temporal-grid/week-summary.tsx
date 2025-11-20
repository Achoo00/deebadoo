"use client"

import React from "react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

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
      const dayHabits = habitStats

      const completedHabits = dayHabits.filter((habit) => habitData[day.dateString]?.includes(habit.habitName))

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

  const getWeeklyStatus = (totalCompleted: number) => {
    if (totalCompleted >= 35) return { label: "Excellent", color: "text-green-500" }
    if (totalCompleted >= 26) return { label: "Good", color: "text-cyan-500" }
    if (totalCompleted >= 21) return { label: "Average", color: "text-yellow-500" }
    return { label: "Poor", color: "text-red-500" }
  }

  const status = getWeeklyStatus(weekStats.totalCompleted)

  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Card className="cyberpunk-card cursor-help">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm futuristic-font text-primary flex items-center">
                  <Target className="h-4 w-4 mr-2" />
                  Completion Rate
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold mb-2">{weekStats.completionRate.toFixed(1)}%</div>
                <Progress value={weekStats.completionRate} className="h-2" />
                <div className="flex justify-between items-center mt-1">
                  <div className="text-xs text-muted-foreground terminal-font">
                    {weekStats.totalCompleted}/{weekStats.totalExpected} tasks
                  </div>
                  <div className={`text-xs font-bold ${status.color}`}>
                    {status.label}
                  </div>
                </div>
              </CardContent>
            </Card>
          </TooltipTrigger>
          <TooltipContent>
            <div className="text-xs space-y-1">
              <p className="font-bold mb-1">Weekly Status:</p>
              <p className="text-green-500">Excellent: 35+</p>
              <p className="text-cyan-500">Good: 26 - 34</p>
              <p className="text-yellow-500">Average: 21 - 25</p>
              <p className="text-red-500">Poor: &lt; 20</p>
            </div>
          </TooltipContent>
        </Tooltip>
      </TooltipProvider>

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
