"use client"
import { useMemo } from "react"
import { format } from "date-fns"
import { CheckCircle2, Circle, Zap } from "lucide-react"

// Import components
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"

// Import hooks
import { useHabits, useHabitStats } from "@/src/features/habits/hooks"

// Import types
import type { HabitCategoryMapping } from "@/src/types"

// Import utils
const cn = (...classes: (string | undefined)[]) => {
  return classes.filter(Boolean).join(' ')
}

interface DailyHabitsSidebarProps {
  habitMappings: HabitCategoryMapping[]
}

export function DailyHabitsSidebar({ habitMappings }: DailyHabitsSidebarProps) {
  const today = format(new Date(), 'yyyy-MM-dd')
  const { addCompletion, removeCompletion, isHabitCompleted } = useHabits()
  const { getCurrentStreak } = useHabitStats({ habitData: {} })

  // Get today's habits with completion status and metadata
  const todaysHabits = useMemo(() => {
    return habitMappings.map(mapping => {
      const todayDate = new Date(today)
      const isCompleted = isHabitCompleted?.(mapping.habitName, todayDate) ?? false
      const streak = getCurrentStreak?.(mapping.habitName) ?? 0
      
      return {
        ...mapping,
        isCompleted,
        currentStreak: streak,
        category: mapping.primaryCategoryId || (mapping.categoryIds?.[0] || 'uncategorized'),
      }
    })
  }, [habitMappings, isHabitCompleted, today, getCurrentStreak])

  const toggleHabitCompletion = (habitName: string, isCompleted: boolean) => {
    try {
      if (isCompleted) {
        removeCompletion?.(habitName, today).catch(err => {
          console.error('Failed to remove completion:', err)
        })
      } else {
        addCompletion?.(habitName, today).catch(err => {
          console.error('Failed to add completion:', err)
        })
      }
    } catch (err) {
      console.error('Error toggling habit completion:', err)
    }
  }

  if (todaysHabits.length === 0) {
    return (
      <Card className="h-full">
        <CardHeader>
          <CardTitle>Today's Habits</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">No habits scheduled for today.</p>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="h-full overflow-hidden">
      <CardHeader className="border-b">
        <div className="flex items-center justify-between">
          <CardTitle>Today's Habits</CardTitle>
          <Badge variant="outline" className="px-3 py-1 text-sm">
            {todaysHabits.filter(h => h.isCompleted).length} of {todaysHabits.length} completed
          </Badge>
        </div>
      </CardHeader>
      {/* Color-transitioning progress bar: red → green */}
      {(() => {
        const total = todaysHabits.length
        const done = todaysHabits.filter(h => h.isCompleted).length
        const pct = total > 0 ? (done / total) * 100 : 0
        // Interpolate hue from 0 (red) to 120 (green) based on pct
        const hue = Math.round((pct / 100) * 120)
        const barColor = `hsl(${hue}, 85%, 45%)`
        return (
          <div className="w-full h-2 bg-muted" title={`${Math.round(pct)}% complete`}>
            <div
              className="h-2 transition-all duration-500 ease-in-out rounded-r"
              style={{ width: `${pct}%`, backgroundColor: barColor }}
            />
          </div>
        )
      })()}
      <CardContent className="p-0">
        <div className="divide-y">
          {todaysHabits.map((habit) => (
            <div
              key={habit.habitName}
              className={cn(
                "flex items-center p-4 hover:bg-muted/50 transition-colors",
                habit.isCompleted ? "opacity-60" : ""
              )}
            >
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full h-8 w-8 mr-3"
                onClick={() => toggleHabitCompletion(habit.habitName, habit.isCompleted)}
              >
                {habit.isCompleted ? (
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                ) : (
                  <Circle className="h-5 w-5 text-muted-foreground" />
                )}
              </Button>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate">{habit.habitName}</p>
                <div className="flex items-center gap-2 mt-1">
                  <Badge variant="outline" className="text-xs">
                    {habit.category}
                  </Badge>
                  {habit.tags?.map(tag => (
                    <Badge key={tag} variant="secondary" className="text-xs">
                      {tag}
                    </Badge>
                  ))}
                </div>
              </div>
              {habit.currentStreak > 0 && (
                <div className="flex items-center text-xs text-muted-foreground ml-2">
                  <Zap className="h-3.5 w-3.5 text-amber-500 mr-1" />
                  {habit.currentStreak}
                </div>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}