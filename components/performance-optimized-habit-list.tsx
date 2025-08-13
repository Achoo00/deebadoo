"use client"

import type React from "react"

import { memo, useState, useCallback } from "react"
import { FixedSizeList as List } from "react-window"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { GripVertical, Zap } from "lucide-react"
import type { HabitStats, Category, HabitCategoryMapping } from "@/lib/types"
import type { HabitXPStats } from "@/lib/xp-system"

interface OptimizedHabitItemProps {
  habit: HabitStats
  mapping: HabitCategoryMapping
  xpStats?: HabitXPStats
  primaryCategory?: Category
  getTagById: (id: string) => any
  getDifficultyColor: (difficulty: number) => string
  getDifficultyLabel: (difficulty: number) => string
}

const OptimizedHabitItem = memo(function OptimizedHabitItem({
  habit,
  mapping,
  xpStats,
  primaryCategory,
  getTagById,
  getDifficultyColor,
  getDifficultyLabel,
}: OptimizedHabitItemProps) {
  return (
    <Card className="relative mb-3">
      <CardContent className="p-4">
        <div className="absolute left-2 top-1/2 transform -translate-y-1/2 cursor-grab">
          <GripVertical className="h-4 w-4 text-muted-foreground" />
        </div>

        <div className="ml-6 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h3 className="font-medium">{habit.habitName}</h3>
              {primaryCategory && (
                <div
                  className="w-3 h-3 rounded-full"
                  style={{ backgroundColor: primaryCategory.color }}
                  title={primaryCategory.name}
                />
              )}
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="font-mono text-xs">
                {habit.totalCompletions}
              </Badge>
              {xpStats && (
                <Badge variant="outline" className="font-mono text-xs">
                  <Zap className="h-3 w-3 mr-1" />
                  {xpStats.totalXP}
                </Badge>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">Frequency</p>
              <p className="font-medium">{habit.weeklyFrequency.toFixed(1)}x</p>
            </div>
            <div>
              <p className="text-muted-foreground">Streak</p>
              <p className="font-medium">{xpStats?.currentStreak || 0} days</p>
            </div>
            <div>
              <p className="text-muted-foreground">This Month</p>
              <p className="font-medium">{habit.completionsThisMonth}</p>
            </div>
            <div>
              <p className="text-muted-foreground">Difficulty</p>
              <p className={`font-medium ${getDifficultyColor(mapping.difficulty)}`}>{mapping.difficulty}/10</p>
            </div>
          </div>

          <Progress value={(habit.completionsThisMonth / 30) * 100} className="h-2" />
        </div>
      </CardContent>
    </Card>
  )
})

interface PerformanceOptimizedHabitListProps {
  habits: HabitStats[]
  habitMappings: HabitCategoryMapping[]
  habitXPStats: HabitXPStats[]
  getCategoryById: (id: string) => Category | undefined
  getTagById: (id: string) => any
}

export function PerformanceOptimizedHabitList({
  habits,
  habitMappings,
  habitXPStats,
  getCategoryById,
  getTagById,
}: PerformanceOptimizedHabitListProps) {
  const [itemHeight] = useState(200)

  const getHabitMapping = useCallback(
    (habitName: string): HabitCategoryMapping => {
      return (
        habitMappings.find((m) => m.habitName === habitName) || {
          habitName,
          categoryIds: [],
          tags: [],
          difficulty: 5,
        }
      )
    },
    [habitMappings],
  )

  const getHabitXPStats = useCallback(
    (habitName: string): HabitXPStats | undefined => {
      return habitXPStats.find((h) => h.habitName === habitName)
    },
    [habitXPStats],
  )

  const getDifficultyColor = useCallback((difficulty: number) => {
    if (difficulty <= 3) return "text-green-600 dark:text-green-400"
    if (difficulty <= 6) return "text-yellow-600 dark:text-yellow-400"
    if (difficulty <= 8) return "text-orange-600 dark:text-orange-400"
    return "text-red-600 dark:text-red-400"
  }, [])

  const getDifficultyLabel = useCallback((difficulty: number) => {
    if (difficulty <= 3) return "Easy"
    if (difficulty <= 6) return "Medium"
    if (difficulty <= 8) return "Hard"
    return "Very Hard"
  }, [])

  const Row = useCallback(
    ({ index, style }: { index: number; style: React.CSSProperties }) => {
      const habit = habits[index]
      const mapping = getHabitMapping(habit.habitName)
      const xpStats = getHabitXPStats(habit.habitName)
      const primaryCategory = mapping.categoryIds[0] ? getCategoryById(mapping.categoryIds[0]) : undefined

      return (
        <div style={style}>
          <OptimizedHabitItem
            habit={habit}
            mapping={mapping}
            xpStats={xpStats}
            primaryCategory={primaryCategory}
            getTagById={getTagById}
            getDifficultyColor={getDifficultyColor}
            getDifficultyLabel={getDifficultyLabel}
          />
        </div>
      )
    },
    [habits, getHabitMapping, getHabitXPStats, getCategoryById, getTagById, getDifficultyColor, getDifficultyLabel],
  )

  // Use virtualization only for large lists
  if (habits.length > 20) {
    return (
      <div className="h-96">
        <List height={384} itemCount={habits.length} itemSize={itemHeight} width="100%">
          {Row}
        </List>
      </div>
    )
  }

  // Render normally for smaller lists
  return (
    <div className="space-y-3">
      {habits.map((habit) => {
        const mapping = getHabitMapping(habit.habitName)
        const xpStats = getHabitXPStats(habit.habitName)
        const primaryCategory = mapping.categoryIds[0] ? getCategoryById(mapping.categoryIds[0]) : undefined

        return (
          <OptimizedHabitItem
            key={habit.habitName}
            habit={habit}
            mapping={mapping}
            xpStats={xpStats}
            primaryCategory={primaryCategory}
            getTagById={getTagById}
            getDifficultyColor={getDifficultyColor}
            getDifficultyLabel={getDifficultyLabel}
          />
        )
      })}
    </div>
  )
}
