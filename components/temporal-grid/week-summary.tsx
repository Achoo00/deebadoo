"use client"

import React from "react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { TrendingUp, TrendingDown, Minus, Target, Zap } from "lucide-react"
import type { DayInfo } from "@/lib/date-utils"
import type { HabitStats, HabitData, HabitCategoryMapping } from "@/lib/types"
import { calculateExpectedCompletions } from "@/lib/habit-analytics"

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

    // Calculate total expected for the week
    habitStats.forEach(stat => {
      const mapping = habitMappings?.find(m => m.habitName === stat.habitName)
      if (mapping?.frequency) {
        totalExpected += calculateExpectedCompletions(mapping.frequency, days.length)
      } else {
        totalExpected += days.length
      }
    })

    days.forEach((day) => {
      const completedHabits = habitStats.filter((habit) => habitData[day.dateString]?.includes(habit.habitName))
      totalCompleted += completedHabits.length

      // Calculate unrounded daily expected for internal rates (Best Day, Trends)
      let dailyExpected = 0
      habitStats.forEach(stat => {
        const mapping = habitMappings?.find(m => m.habitName === stat.habitName)
        if (mapping?.frequency) {
          if (mapping.frequency.period === 'daily') dailyExpected += mapping.frequency.target
          else if (mapping.frequency.period === 'weekly') dailyExpected += mapping.frequency.target / 7
          else if (mapping.frequency.period === 'monthly') dailyExpected += mapping.frequency.target / 30
        } else {
          dailyExpected += 1
        }
      })

      dailyStats[day.dateString] = {
        expected: dailyExpected,
        completed: completedHabits.length,
      }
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

  const getWeeklyStatus = (rate: number) => {
    if (rate >= 65) return { label: "Excellent", color: "text-green-500" }
    if (rate >= 55) return { label: "Good", color: "text-cyan-500" }
    if (rate >= 45) return { label: "Average", color: "text-yellow-500" }
    return { label: "Poor", color: "text-red-500" }
  }

  const status = getWeeklyStatus(weekStats.completionRate)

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
                    {weekStats.totalCompleted} / {weekStats.totalExpected} completed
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
              <p className="text-green-500">Excellent: 65%+</p>
              <p className="text-cyan-500">Good: 55% - 64%</p>
              <p className="text-yellow-500">Average: 45% - 54%</p>
              <p className="text-red-500">Poor: &lt; 45%</p>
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
            let lastWeekCompleted = 0
            const lastWeekDates = days.map(day => {
              const d = new Date(day.date)
              d.setDate(d.getDate() - 7)
              const year = d.getFullYear()
              const month = String(d.getMonth() + 1).padStart(2, "0")
              const dateStr = String(d.getDate()).padStart(2, "0")
              return `${year}-${month}-${dateStr}`
            })

            lastWeekDates.forEach(dateStr => {
              const completedHabits = habitStats.filter(habit => habitData[dateStr]?.includes(habit.habitName))
              lastWeekCompleted += completedHabits.length
            })

            const lastWeekRate = weekStats.totalExpected > 0 ? (lastWeekCompleted / weekStats.totalExpected) * 100 : 0
            const currentWeekRate = weekStats.completionRate

            const trend = currentWeekRate - lastWeekRate

            return (
              <div className="flex flex-col">
                <div className="flex items-center mb-1">
                  {trend > 0.5 ? (
                    <>
                      <TrendingUp className="h-5 w-5 text-primary mr-2" />
                      <span className="text-primary font-bold">Improving</span>
                    </>
                  ) : trend < -0.5 ? (
                    <>
                      <TrendingDown className="h-5 w-5 text-destructive mr-2" />
                      <span className="text-destructive font-bold">Declining</span>
                    </>
                  ) : (
                    <>
                      <Minus className="h-5 w-5 text-muted-foreground mr-2" />
                      <span className="text-muted-foreground font-bold">Stable</span>
                    </>
                  )}
                </div>
                <div className="text-xs text-muted-foreground terminal-font">
                  vs prev {lastWeekRate.toFixed(1)}%
                </div>
              </div>
            )
          })()}
        </CardContent>
      </Card>
    </div>
  )
}
