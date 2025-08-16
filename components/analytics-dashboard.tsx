"use client"

import { useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
} from "recharts"
import {
  TrendingUp,
  TrendingDown,
  Calendar,
  Target,
  Award,
  Activity,
  BarChart3,
  PieChartIcon,
  Zap,
  Hexagon,
} from "lucide-react"
import {
  analyzeDayOfWeekProductivity,
  calculateWeeklyTrends,
  analyzeHabitTrends,
  generateProductivityInsights,
  calculateExpectedVsActual,
} from "@/lib/analytics"
import type { HabitData, HabitStats, Category, HabitCategoryMapping } from "@/lib/types"
import type { CategoryXP, HabitXPStats } from "@/lib/xp-system"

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
  const dayOfWeekStats = useMemo(() => analyzeDayOfWeekProductivity(habitData), [habitData])
  const weeklyTrends = useMemo(() => calculateWeeklyTrends(habitData), [habitData])
  const habitTrends = useMemo(() => analyzeHabitTrends(habitData, habitStats), [habitData, habitStats])
  const insights = useMemo(
    () => generateProductivityInsights(habitData, habitStats, dayOfWeekStats),
    [habitData, habitStats, dayOfWeekStats],
  )
  const expectedVsActual = useMemo(() => calculateExpectedVsActual(habitStats), [habitStats])

  const radarChartData = useMemo(() => {
    if (categories.length === 0 || categoryXPStats.length === 0) return []

    const safeCategoryXPStats = [...categoryXPStats]
    const maxXP = Math.max(...safeCategoryXPStats.map((cat) => cat.totalXP), 1)

    return categories.map((category) => {
      const categoryXP = safeCategoryXPStats.find((xp) => xp.categoryId === category.id)
      const normalizedXP = categoryXP ? (categoryXP.totalXP / maxXP) * 100 : 0

      return {
        category: category.name,
        strength: normalizedXP,
        totalXP: categoryXP?.totalXP || 0,
        level: categoryXP?.level || 1,
        color: category.color,
        icon: category.icon,
      }
    })
  }, [categories, categoryXPStats])

  const xpInsights = useMemo(() => {
    if (categoryXPStats.length === 0) return null

    const safeCategoryXPStats = [...categoryXPStats]
    const totalXP = safeCategoryXPStats.reduce((sum, cat) => sum + cat.totalXP, 0)
    const strongestCategory = safeCategoryXPStats.reduce(
      (max, cat) => (cat.totalXP > max.totalXP ? cat : max),
      safeCategoryXPStats[0],
    )
    const weakestCategory = safeCategoryXPStats.reduce(
      (min, cat) => (cat.totalXP < min.totalXP ? cat : min),
      safeCategoryXPStats[0],
    )

    const averageLevel = safeCategoryXPStats.reduce((sum, cat) => sum + cat.level, 0) / safeCategoryXPStats.length
    const balanceScore =
      100 -
      ((Math.max(...safeCategoryXPStats.map((c) => c.totalXP)) -
        Math.min(...safeCategoryXPStats.map((c) => c.totalXP))) /
        Math.max(...safeCategoryXPStats.map((c) => c.totalXP))) *
        100

    return {
      totalXP,
      strongestCategory,
      weakestCategory,
      averageLevel,
      balanceScore,
    }
  }, [categoryXPStats])

  const COLORS = ["#0088FE", "#00C49F", "#FFBB28", "#FF8042", "#8884D8", "#82CA9D", "#FFC658"]

  const getTrendIcon = (trend: "improving" | "declining" | "stable") => {
    switch (trend) {
      case "improving":
        return <TrendingUp className="h-4 w-4 text-green-500" />
      case "declining":
        return <TrendingDown className="h-4 w-4 text-red-500" />
      default:
        return <Activity className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusColor = (status: "ahead" | "behind" | "on-track") => {
    switch (status) {
      case "ahead":
        return "text-green-600 dark:text-green-400"
      case "behind":
        return "text-red-600 dark:text-red-400"
      default:
        return "text-blue-600 dark:text-blue-400"
    }
  }

  return (
    <div className="space-y-6">
      {/* Key Insights */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-500" />
              <div>
                <p className="text-sm text-muted-foreground">Best Day</p>
                <p className="text-2xl font-bold">{insights.bestDay.dayName}</p>
                <p className="text-xs text-muted-foreground">{insights.bestDay.completions} completions</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-green-500" />
              <div>
                <p className="text-sm text-muted-foreground">Completion Rate</p>
                <p className="text-2xl font-bold">{insights.completionRate.toFixed(1)}%</p>
                <p className="text-xs text-muted-foreground">vs expected</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {xpInsights && (
          <>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2">
                  <Zap className="h-5 w-5 text-yellow-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Total XP</p>
                    <p className="text-2xl font-bold">{xpInsights.totalXP.toLocaleString()}</p>
                    <p className="text-xs text-muted-foreground">experience points</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2">
                  <Hexagon className="h-5 w-5 text-purple-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Balance Score</p>
                    <p className="text-2xl font-bold">{Math.round(xpInsights.balanceScore)}%</p>
                    <p className="text-xs text-muted-foreground">category balance</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {!xpInsights && (
          <>
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2">
                  <Award className="h-5 w-5 text-yellow-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Most Consistent</p>
                    <p className="text-lg font-bold truncate">{insights.mostConsistentHabit}</p>
                    <p className="text-xs text-muted-foreground">habit</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-2">
                  <Activity className="h-5 w-5 text-purple-500" />
                  <div>
                    <p className="text-sm text-muted-foreground">Daily Average</p>
                    <p className="text-2xl font-bold">{insights.averageHabitsPerDay.toFixed(1)}</p>
                    <p className="text-xs text-muted-foreground">habits/day</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>

      <Tabs defaultValue={radarChartData.length > 0 ? "categories" : "trends"} className="w-full">
        <TabsList className={`grid w-full ${radarChartData.length > 0 ? "grid-cols-5" : "grid-cols-4"}`}>
          {radarChartData.length > 0 && <TabsTrigger value="categories">Categories</TabsTrigger>}
          <TabsTrigger value="trends">Trends</TabsTrigger>
          <TabsTrigger value="productivity">Productivity</TabsTrigger>
          <TabsTrigger value="performance">Performance</TabsTrigger>
          <TabsTrigger value="insights">Insights</TabsTrigger>
        </TabsList>

        {radarChartData.length > 0 && (
          <TabsContent value="categories" className="space-y-6">
            {/* Category Strength Radar Chart */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Hexagon className="h-5 w-5" />
                  Category Strength Overview
                </CardTitle>
                <CardDescription>
                  Visual representation of your balanced habit completion across categories
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <ResponsiveContainer width="100%" height={300}>
                    <RadarChart data={radarChartData}>
                      <PolarGrid />
                      <PolarAngleAxis dataKey="category" />
                      <PolarRadiusAxis angle={90} domain={[0, 100]} />
                      <Radar
                        name="Category Strength"
                        dataKey="strength"
                        stroke="#8884d8"
                        fill="#8884d8"
                        fillOpacity={0.3}
                        strokeWidth={2}
                      />
                      <Tooltip
                        formatter={(value: number, name: string, props: any) => [
                          `${Math.round(value)}% strength (${props.payload.totalXP} XP)`,
                          `Level ${props.payload.level}`,
                        ]}
                      />
                    </RadarChart>
                  </ResponsiveContainer>

                  <div className="space-y-3">
                    <h4 className="font-medium">Category Breakdown</h4>
                    {[...radarChartData]
                      .sort((a, b) => b.totalXP - a.totalXP)
                      .map((category) => (
                        <div
                          key={category.category}
                          className="flex items-center justify-between p-3 border rounded-lg"
                        >
                          <div className="flex items-center gap-3">
                            <span className="text-lg">{category.icon}</span>
                            <div>
                              <p className="font-medium">{category.category}</p>
                              <p className="text-sm text-muted-foreground">Level {category.level}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-medium">{category.totalXP.toLocaleString()} XP</p>
                            <p className="text-sm text-muted-foreground">{Math.round(category.strength)}% strength</p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* XP Distribution */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChartIcon className="h-5 w-5" />
                  XP Distribution by Category
                </CardTitle>
                <CardDescription>See how your experience points are distributed across categories</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <ResponsiveContainer width="100%" height={250}>
                    <PieChart>
                      <Pie
                        data={radarChartData.filter((cat) => cat.totalXP > 0)}
                        cx="50%"
                        cy="50%"
                        outerRadius={80}
                        fill="#8884d8"
                        dataKey="totalXP"
                        label={({ category, totalXP }) => `${category}: ${totalXP}`}
                      >
                        {radarChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip formatter={(value: number) => [`${value} XP`, "Experience Points"]} />
                    </PieChart>
                  </ResponsiveContainer>

                  <div className="space-y-2">
                    {[...radarChartData]
                      .filter((cat) => cat.totalXP > 0)
                      .sort((a, b) => b.totalXP - a.totalXP)
                      .map((category) => (
                        <div key={category.category} className="flex items-center gap-2">
                          <div className="w-3 h-3 rounded" style={{ backgroundColor: category.color }} />
                          <span className="text-sm flex-1">{category.category}</span>
                          <Badge variant="secondary">{category.totalXP.toLocaleString()} XP</Badge>
                        </div>
                      ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Category Insights */}
            {xpInsights && (
              <Card>
                <CardHeader>
                  <CardTitle>Category Insights</CardTitle>
                  <CardDescription>Personalized recommendations for balanced growth</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg">
                      <h3 className="font-medium text-green-900 dark:text-green-100">Strongest Category</h3>
                      <p className="text-sm text-green-700 dark:text-green-300">
                        {getCategoryById?.(xpInsights.strongestCategory.categoryId)?.name || "Unknown"} is your
                        strongest category with {xpInsights.strongestCategory.totalXP.toLocaleString()} XP at Level{" "}
                        {xpInsights.strongestCategory.level}.
                      </p>
                    </div>

                    <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                      <h3 className="font-medium text-blue-900 dark:text-blue-100">Growth Opportunity</h3>
                      <p className="text-sm text-blue-700 dark:text-blue-300">
                        Focus on {getCategoryById?.(xpInsights.weakestCategory.categoryId)?.name || "Unknown"} to
                        improve balance. Currently at {xpInsights.weakestCategory.totalXP.toLocaleString()} XP (Level{" "}
                        {xpInsights.weakestCategory.level}).
                      </p>
                    </div>

                    <div className="p-4 bg-purple-50 dark:bg-purple-950 rounded-lg">
                      <h3 className="font-medium text-purple-900 dark:text-purple-100">Balance Assessment</h3>
                      <p className="text-sm text-purple-700 dark:text-purple-300">
                        Your category balance score is {Math.round(xpInsights.balanceScore)}%.
                        {xpInsights.balanceScore > 80
                          ? " Excellent balance across all categories!"
                          : xpInsights.balanceScore > 60
                            ? " Good balance with room for improvement."
                            : " Consider focusing on underperforming categories."}
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>
        )}

        <TabsContent value="trends" className="space-y-6">
          {/* Weekly Trends */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BarChart3 className="h-5 w-5" />
                Weekly Completion Trends
              </CardTitle>
              <CardDescription>Track your habit completion patterns over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={weeklyTrends}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="weekStart" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="completions" stroke="#8884d8" strokeWidth={2} />
                  <Line type="monotone" dataKey="uniqueHabits" stroke="#82ca9d" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Habit Trends */}
          <Card>
            <CardHeader>
              <CardTitle>Individual Habit Trends</CardTitle>
              <CardDescription>See how each habit is performing over time</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {[...habitTrends].slice(0, 5).map((trend) => (
                  <div key={trend.habitName} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      {getTrendIcon(trend.overallTrend)}
                      <div>
                        <h3 className="font-medium">{trend.habitName}</h3>
                        <p className="text-sm text-muted-foreground">
                          {trend.overallTrend === "stable"
                            ? "Stable performance"
                            : `${Math.abs(trend.trendPercentage).toFixed(1)}% ${trend.overallTrend}`}
                        </p>
                      </div>
                    </div>
                    <Badge
                      variant={
                        trend.overallTrend === "improving"
                          ? "default"
                          : trend.overallTrend === "declining"
                            ? "destructive"
                            : "secondary"
                      }
                    >
                      {trend.overallTrend}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="productivity" className="space-y-6">
          {/* Day of Week Analysis */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Productivity by Day of Week
              </CardTitle>
              <CardDescription>Discover your most and least productive days</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dayOfWeekStats}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="dayName" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="completions" fill="#8884d8" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Day Details */}
          <Card>
            <CardHeader>
              <CardTitle>Daily Productivity Breakdown</CardTitle>
              <CardDescription>Detailed view of your productivity patterns</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {dayOfWeekStats.map((day) => (
                  <div key={day.dayName} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-medium">{day.dayName}</h3>
                      <Badge variant="secondary">{day.completions} completions</Badge>
                    </div>
                    <Progress value={day.productivity} className="mb-2" />
                    <p className="text-sm text-muted-foreground">
                      {day.habits.length} unique habits • {day.productivity.toFixed(1)}% productivity
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          {/* Expected vs Actual */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Expected vs Actual Performance
              </CardTitle>
              <CardDescription>See how you're tracking against your goals</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {expectedVsActual.map((performance) => (
                  <div key={performance.habitName} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-medium">{performance.habitName}</span>
                      <div className="flex items-center gap-2">
                        <span className="text-sm text-muted-foreground">
                          {performance.actual}/{performance.expected}
                        </span>
                        <Badge
                          variant={
                            performance.status === "ahead"
                              ? "default"
                              : performance.status === "behind"
                                ? "destructive"
                                : "secondary"
                          }
                        >
                          {performance.rate.toFixed(0)}%
                        </Badge>
                      </div>
                    </div>
                    <Progress
                      value={Math.min(performance.rate, 100)}
                      className={`h-2 ${performance.status === "ahead" ? "bg-green-100" : performance.status === "behind" ? "bg-red-100" : ""}`}
                    />
                    <p className={`text-xs ${getStatusColor(performance.status)}`}>
                      {performance.status === "ahead"
                        ? `${(performance.rate - 100).toFixed(0)}% ahead of target`
                        : performance.status === "behind"
                          ? `${(100 - performance.rate).toFixed(0)}% behind target`
                          : "On track"}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Performance Distribution */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <PieChartIcon className="h-5 w-5" />
                Performance Distribution
              </CardTitle>
              <CardDescription>Overview of how your habits are performing</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <ResponsiveContainer width="100%" height={200}>
                  <PieChart>
                    <Pie
                      data={[
                        { name: "Ahead", value: expectedVsActual.filter((p) => p.status === "ahead").length },
                        { name: "On Track", value: expectedVsActual.filter((p) => p.status === "on-track").length },
                        { name: "Behind", value: expectedVsActual.filter((p) => p.status === "behind").length },
                      ]}
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {[
                        { name: "Ahead", value: expectedVsActual.filter((p) => p.status === "ahead").length },
                        { name: "On Track", value: expectedVsActual.filter((p) => p.status === "on-track").length },
                        { name: "Behind", value: expectedVsActual.filter((p) => p.status === "behind").length },
                      ].map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-green-500 rounded" />
                    <span className="text-sm">Ahead of target</span>
                    <Badge variant="secondary">{expectedVsActual.filter((p) => p.status === "ahead").length}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-blue-500 rounded" />
                    <span className="text-sm">On track</span>
                    <Badge variant="secondary">{expectedVsActual.filter((p) => p.status === "on-track").length}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 bg-red-500 rounded" />
                    <span className="text-sm">Behind target</span>
                    <Badge variant="secondary">{expectedVsActual.filter((p) => p.status === "behind").length}</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="insights" className="space-y-6">
          {/* Actionable Insights */}
          <Card>
            <CardHeader>
              <CardTitle>Actionable Insights</CardTitle>
              <CardDescription>Personalized recommendations based on your data</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="p-4 bg-blue-50 dark:bg-blue-950 rounded-lg">
                  <h3 className="font-medium text-blue-900 dark:text-blue-100">Peak Performance Day</h3>
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    You're most productive on {insights.bestDay.dayName}s with {insights.bestDay.completions}{" "}
                    completions on average. Consider scheduling important habits on this day.
                  </p>
                </div>

                <div className="p-4 bg-yellow-50 dark:bg-yellow-950 rounded-lg">
                  <h3 className="font-medium text-yellow-900 dark:text-yellow-100">Improvement Opportunity</h3>
                  <p className="text-sm text-yellow-700 dark:text-yellow-300">
                    {insights.worstDay.dayName}s show lower productivity ({insights.worstDay.completions} completions).
                    Try adding easier habits or reducing your load on this day.
                  </p>
                </div>

                <div className="p-4 bg-green-50 dark:bg-green-950 rounded-lg">
                  <h3 className="font-medium text-green-900 dark:text-green-100">Consistency Champion</h3>
                  <p className="text-sm text-green-700 dark:text-green-300">
                    "{insights.mostConsistentHabit}" is your most consistent habit. Use this as a foundation to build
                    other habits around.
                  </p>
                </div>

                {insights.completionRate < 80 && (
                  <div className="p-4 bg-red-50 dark:bg-red-950 rounded-lg">
                    <h3 className="font-medium text-red-900 dark:text-red-100">Focus Needed</h3>
                    <p className="text-sm text-red-700 dark:text-red-300">
                      Your completion rate is {insights.completionRate.toFixed(1)}%. Consider reducing the number of
                      habits or adjusting your expectations to build momentum.
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Habit Recommendations */}
          <Card>
            <CardHeader>
              <CardTitle>Smart Recommendations</CardTitle>
              <CardDescription>Data-driven suggestions for habit optimization</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {[...habitTrends]
                  .filter((trend) => trend.overallTrend === "declining")
                  .slice(0, 3)
                  .map((trend) => (
                    <div key={trend.habitName} className="flex items-center gap-3 p-3 border rounded-lg">
                      <TrendingDown className="h-4 w-4 text-red-500" />
                      <div>
                        <p className="font-medium">{trend.habitName}</p>
                        <p className="text-sm text-muted-foreground">
                          Declining by {Math.abs(trend.trendPercentage).toFixed(1)}% - consider reducing difficulty or
                          frequency
                        </p>
                      </div>
                    </div>
                  ))}

                {[...habitTrends]
                  .filter((trend) => trend.overallTrend === "improving")
                  .slice(0, 2)
                  .map((trend) => (
                    <div key={trend.habitName} className="flex items-center gap-3 p-3 border rounded-lg">
                      <TrendingUp className="h-4 w-4 text-green-500" />
                      <div>
                        <p className="font-medium">{trend.habitName}</p>
                        <p className="text-sm text-muted-foreground">
                          Improving by {trend.trendPercentage.toFixed(1)}% - great momentum! Consider increasing
                          difficulty
                        </p>
                      </div>
                    </div>
                  ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
