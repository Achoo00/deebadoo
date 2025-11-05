"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { XPProgressBar } from "@/components/xp-progress-bar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Trophy, Zap, Target, TrendingUp, Award, Star } from "lucide-react"
import type { Category, HabitCategoryMapping, CategoryXP, HabitXPStats } from "@/lib/types"
interface XPDashboardProps {
  categoryXPStats: CategoryXP[]
  habitXPStats: HabitXPStats[]
  categories: Category[]
  totalXP: any
  overallLevel: {
    level: number
    currentLevelXP: number
    nextLevelXP: number
    progress: number
  }
  habitMappings: HabitCategoryMapping[]
  getCategoryById: (id: string) => Category | undefined
  // Add these new props
  levelUpNotifications?: Array<{ categoryId: string; newLevel: number }>
  onDismissNotification?: (id: string) => void
}

export function XPDashboard({
  categoryXPStats,
  habitXPStats,
  categories,
  totalXP,
  overallLevel,
  getCategoryById,
}: XPDashboardProps) {
  const topCategories = [...categoryXPStats].sort((a, b) => b.totalXP - a.totalXP).slice(0, 5)
  const topHabits = [...habitXPStats].sort((a, b) => b.totalXP - a.totalXP).slice(0, 5)

  return (
    <div className="space-y-6">
      {/* Overall Progress */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-yellow-500" />
            Overall Progress
          </CardTitle>
          <CardDescription>Your total XP and level across all categories</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-2xl font-bold">Level {overallLevel.level}</h3>
                <p className="text-muted-foreground">
                  {overallLevel.currentLevelXP.toLocaleString()} / {overallLevel.nextLevelXP.toLocaleString()} XP
                </p>
              </div>
              <Badge variant="secondary" className="text-lg px-4 py-2">
                <Zap className="h-4 w-4 mr-2" />
                {totalXP.toLocaleString()} Total XP
              </Badge>
            </div>
            <Progress value={overallLevel.progress * 100} className="h-4" />
            <div className="flex justify-between text-sm text-muted-foreground">
              <span>{Math.round(overallLevel.progress * 100)}% to next level</span>
              <span>{(overallLevel.nextLevelXP - overallLevel.currentLevelXP).toLocaleString()} XP needed</span>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="categories" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="categories">Categories</TabsTrigger>
          <TabsTrigger value="habits">Top Habits</TabsTrigger>
          <TabsTrigger value="stats">Statistics</TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Category Progress
              </CardTitle>
              <CardDescription>XP and levels for each category (hover to animate)</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {categoryXPStats
                  .filter((cat) => cat.totalXP > 0)
                  .sort((a, b) => b.totalXP - a.totalXP)
                  .map((categoryXP) => {
                    const category = getCategoryById(categoryXP.categoryId)
                    return category ? (
                      <XPProgressBar
                        key={categoryXP.categoryId}
                        categoryXP={categoryXP}
                        category={category}
                        size="md"
                      />
                    ) : null
                  })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="habits" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Star className="h-5 w-5" />
                Top Performing Habits
              </CardTitle>
              <CardDescription>Your highest XP earning habits</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {topHabits.map((habit, index) => {
                  const category = habit.categoryId ? getCategoryById(habit.categoryId) : null
                  return (
                    <div key={habit.habitName} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <Badge variant="secondary" className="w-8 h-8 rounded-full flex items-center justify-center">
                          {index + 1}
                        </Badge>
                        <div>
                          <h3 className="font-medium">{habit.habitName}</h3>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            {category && (
                              <Badge
                                variant="outline"
                                style={{ borderColor: category.color, color: category.color }}
                                className="text-xs"
                              >
                                {category.icon} {category.name}
                              </Badge>
                            )}
                            <span>Streak: {habit.currentStreak} days</span>
                            <span>Consistency: {Math.round(habit.consistencyScore * 100)}%</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-semibold">{habit.totalXP.toLocaleString()} XP</div>
                        <div className="text-sm text-muted-foreground">
                          {habit.averageXPPerCompletion} XP/completion
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="stats" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-yellow-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Active Categories</p>
                    <p className="text-2xl font-bold text-white bg-slate-800 px-3 py-1 rounded-md inline-block">
                      {categoryXPStats.filter((cat) => cat.totalXP > 0).length}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Avg XP/Habit</p>
                    <p className="text-2xl font-bold text-white bg-slate-800 px-3 py-1 rounded-md inline-block">
                      {habitXPStats.length > 0 ? Math.round(totalXP / habitXPStats.length).toLocaleString() : 0}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Highest Streak</p>
                    <p className="text-2xl font-bold text-white bg-slate-800 px-3 py-1 rounded-md inline-block">
                      {Math.max(...habitXPStats.map((h) => h.longestStreak), 0)} days
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-purple-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Top Category Level</p>
                    <p className="text-2xl font-bold text-white bg-slate-800 px-3 py-1 rounded-md inline-block">
                      {Math.max(...categoryXPStats.map((c) => c.level), 0)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* XP Breakdown */}
          <Card>
            <CardHeader>
              <CardTitle>XP Breakdown by Category</CardTitle>
              <CardDescription>See how your XP is distributed across categories</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {topCategories.map((categoryXP) => {
                  const category = getCategoryById(categoryXP.categoryId)
                  const percentage = totalXP > 0 ? (categoryXP.totalXP / totalXP) * 100 : 0

                  return category ? (
                    <div key={categoryXP.categoryId} className="space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span>{category.icon}</span>
                          <span className="font-medium">{category.name}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-semibold text-white bg-slate-800 px-2 py-1 rounded">
                            {categoryXP.totalXP.toLocaleString()} XP
                          </span>
                          <span className="text-sm text-muted-foreground ml-2">({percentage.toFixed(1)}%)</span>
                        </div>
                      </div>
                      <Progress value={percentage} className="h-2" style={{ backgroundColor: category.color + "20" }} />
                    </div>
                  ) : null
                })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
