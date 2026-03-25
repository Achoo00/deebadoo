"use client"

import { useState, useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ChevronDown, ChevronUp, Search, SortAsc, SortDesc, Target, Zap, GripVertical } from "lucide-react"
import { XPProgressBar } from "@/components/xp-progress-bar"
import { startOfMonth, endOfMonth, differenceInDays } from "date-fns"
import { calculateExpectedCompletions } from "@/lib/habit-analytics"
import type { HabitStats, Category, Tag, HabitCategoryMapping, CategoryXP, HabitXPStats } from "@/lib/types"

interface HabitDashboardProps {
  habitStats: HabitStats[]
  categories: Category[]
  tags: Tag[]
  habitMappings: HabitCategoryMapping[]
  categoryXPStats: CategoryXP[]
  habitXPStats: HabitXPStats[]
  getCategoryById: (id: string) => Category | undefined
  getTagById: (id: string) => Tag | undefined
}

type SortOption = "name" | "completions" | "frequency" | "xp" | "streak" | "difficulty"
type FilterStatus = "all" | "active" | "inactive"

export function HabitDashboard({
  habitStats,
  categories,
  tags,
  habitMappings,
  categoryXPStats,
  habitXPStats,
  getCategoryById,
  getTagById,
}: HabitDashboardProps) {
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set())
  const [sortBy, setSortBy] = useState<SortOption>("xp")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
  const [filterStatus, setFilterStatus] = useState<FilterStatus>("all")
  const [filterCategory, setFilterCategory] = useState<string>("all")
  const [filterTag, setFilterTag] = useState<string>("all")
  const [searchQuery, setSearchQuery] = useState("")

  const toggleCategory = (categoryId: string) => {
    const newCollapsed = new Set(collapsedCategories)
    if (newCollapsed.has(categoryId)) {
      newCollapsed.delete(categoryId)
    } else {
      newCollapsed.add(categoryId)
    }
    setCollapsedCategories(newCollapsed)
  }

  const getHabitMapping = (habitName: string): HabitCategoryMapping => {
    return (
      habitMappings.find((m) => m.habitName === habitName) || {
        habitName,
        categoryIds: [],
        tags: [],
        difficulty: 5,
      }
    )
  }

  const getHabitXPStats = (habitName: string): HabitXPStats | undefined => {
    return habitXPStats.find((h) => h.habitName === habitName)
  }

  const getDifficultyColor = (difficulty: number) => {
    if (difficulty <= 3) return "text-green-600 dark:text-green-400"
    if (difficulty <= 6) return "text-yellow-600 dark:text-yellow-400"
    if (difficulty <= 8) return "text-orange-600 dark:text-orange-400"
    return "text-red-600 dark:text-red-400"
  }

  const getDifficultyLabel = (difficulty: number) => {
    if (difficulty <= 3) return "Easy"
    if (difficulty <= 6) return "Medium"
    if (difficulty <= 8) return "Hard"
    return "Very Hard"
  }

  // Enhanced filtering and sorting
  const filteredAndSortedHabits = useMemo(() => {
    const filtered = habitStats.filter((habit) => {
      const mapping = getHabitMapping(habit.habitName)
      const xpStats = getHabitXPStats(habit.habitName)

      // Search filter
      if (searchQuery && !habit.habitName.toLowerCase().includes(searchQuery.toLowerCase())) {
        return false
      }

      // Status filter
      if (filterStatus === "active" && habit.daysSinceLastCompletion > 7) return false
      if (filterStatus === "inactive" && habit.daysSinceLastCompletion <= 7) return false

      // Category filter
      if (filterCategory !== "all" && !mapping.categoryIds.includes(filterCategory)) return false

      // Tag filter
      if (filterTag !== "all" && !mapping.tags.includes(filterTag)) return false

      return true
    })

    // Sort habits
    filtered.sort((a, b) => {
      const mappingA = getHabitMapping(a.habitName)
      const mappingB = getHabitMapping(b.habitName)
      const xpStatsA = getHabitXPStats(a.habitName)
      const xpStatsB = getHabitXPStats(b.habitName)

      let comparison = 0

      switch (sortBy) {
        case "name":
          comparison = a.habitName.localeCompare(b.habitName)
          break
        case "completions":
          comparison = a.totalCompletions - b.totalCompletions
          break
        case "frequency":
          comparison = a.weeklyFrequency - b.weeklyFrequency
          break
        case "xp":
          comparison = (xpStatsA?.totalXP || 0) - (xpStatsB?.totalXP || 0)
          break
        case "streak":
          comparison = (xpStatsA?.currentStreak || 0) - (xpStatsB?.currentStreak || 0)
          break
        case "difficulty":
          comparison = mappingA.difficulty - mappingB.difficulty
          break
      }

      return sortOrder === "asc" ? comparison : -comparison
    })

    return filtered
  }, [habitStats, habitMappings, habitXPStats, searchQuery, filterStatus, filterCategory, filterTag, sortBy, sortOrder])

  // Group habits by category
  const habitsByCategory = useMemo(() => {
    const grouped = new Map<string, HabitStats[]>()
    const uncategorized: HabitStats[] = []

    filteredAndSortedHabits.forEach((habit) => {
      const mapping = getHabitMapping(habit.habitName)
      const primaryCategory = mapping.categoryIds[0] // Assuming primary category is the first one

      if (primaryCategory) {
        if (!grouped.has(primaryCategory)) {
          grouped.set(primaryCategory, [])
        }
        grouped.get(primaryCategory)!.push(habit)
      } else {
        uncategorized.push(habit)
      }
    })

    return { grouped, uncategorized }
  }, [filteredAndSortedHabits, habitMappings])

  const renderHabitCard = (habit: HabitStats) => {
    const mapping = getHabitMapping(habit.habitName)
    const xpStats = getHabitXPStats(habit.habitName)
    const primaryCategory = mapping.categoryIds[0] ? getCategoryById(mapping.categoryIds[0]) : null

    const currentDate = new Date()
    const monthStart = startOfMonth(currentDate)
    const monthEnd = endOfMonth(currentDate)
    const daysInMonth = differenceInDays(monthEnd, monthStart) + 1
    const expectedMonthly = mapping.frequency 
      ? calculateExpectedCompletions(mapping.frequency, daysInMonth) 
      : daysInMonth
    const targetDisplay = expectedMonthly > 0 ? expectedMonthly : "-"
    const progressValue = expectedMonthly > 0 ? Math.min((habit.completionsThisMonth / expectedMonthly) * 100, 100) : 0

    return (
      <Card key={habit.habitName} className="relative">
        <CardContent className="p-4">
          {/* Drag handle */}
          <div className="absolute left-2 top-1/2 transform -translate-y-1/2 cursor-grab">
            <GripVertical className="h-4 w-4 text-muted-foreground" />
          </div>

          <div className="ml-6 space-y-3">
            {/* Header */}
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
                  {habit.totalCompletions} completions
                </Badge>
                {xpStats && (
                  <Badge variant="outline" className="font-mono text-xs">
                    <Zap className="h-3 w-3 mr-1" />
                    {xpStats.totalXP}
                  </Badge>
                )}
              </div>
            </div>

            {/* Stats Row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div>
                <p className="text-muted-foreground">Weekly Frequency</p>
                <p className="font-medium">{habit.weeklyFrequency.toFixed(1)}x</p>
              </div>
              <div>
                <p className="text-muted-foreground">Current Streak</p>
                <p className="font-medium">{xpStats?.currentStreak || 0} days</p>
              </div>
              <div>
                <p className="text-muted-foreground">This Month</p>
                <p className="font-medium">{habit.completionsThisMonth}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Difficulty</p>
                <p className={`font-medium ${getDifficultyColor(mapping.difficulty)}`}>
                  {mapping.difficulty}/10 ({getDifficultyLabel(mapping.difficulty)})
                </p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Monthly Progress</span>
                <span>{habit.completionsThisMonth} / {targetDisplay} target</span>
              </div>
              <Progress value={progressValue} className="h-2" />
            </div>

            {/* Tags */}
            {mapping.tags.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {mapping.tags.map((tagId) => {
                  const tag = getTagById(tagId)
                  return tag ? (
                    <Badge
                      key={tagId}
                      variant="outline"
                      className="text-xs"
                      style={{ borderColor: tag.color, color: tag.color }}
                    >
                      {tag.name}
                    </Badge>
                  ) : null
                })}
              </div>
            )}

            {/* Last completion indicator */}
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>
                Last completed:{" "}
                {habit.daysSinceLastCompletion === 0
                  ? "Today"
                  : habit.daysSinceLastCompletion === 1
                    ? "Yesterday"
                    : `${habit.daysSinceLastCompletion} days ago`}
              </span>
              {xpStats && <span>Consistency: {Math.round(xpStats.consistencyScore * 100)}%</span>}
            </div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Controls */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Habit Dashboard
          </CardTitle>
          <CardDescription>Manage and track your habits with advanced filtering and sorting</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search habits..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Sort */}
            <div className="flex gap-2">
              <Select value={sortBy} onValueChange={(value: SortOption) => setSortBy(value)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="name">Name</SelectItem>
                  <SelectItem value="completions">Completions</SelectItem>
                  <SelectItem value="frequency">Frequency</SelectItem>
                  <SelectItem value="xp">XP</SelectItem>
                  <SelectItem value="streak">Streak</SelectItem>
                  <SelectItem value="difficulty">Difficulty</SelectItem>
                </SelectContent>
              </Select>
              <Button variant="outline" size="icon" onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}>
                {sortOrder === "asc" ? <SortAsc className="h-4 w-4" /> : <SortDesc className="h-4 w-4" />}
              </Button>
            </div>

            {/* Status Filter */}
            <Select value={filterStatus} onValueChange={(value: FilterStatus) => setFilterStatus(value)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Habits</SelectItem>
                <SelectItem value="active">Active &lt; 7 days</SelectItem>
                <SelectItem value="inactive">Inactive &gt; 7 days</SelectItem>
              </SelectContent>
            </Select>

            {/* Category Filter */}
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger>
                <SelectValue placeholder="All Categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    <div className="flex items-center gap-2">
                      <span>{category.icon}</span>
                      {category.name}
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Quick Stats */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4">
            <div className="text-center">
              <p className="text-2xl font-bold">{filteredAndSortedHabits.length}</p>
              <p className="text-sm text-muted-foreground">Total Habits</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">
                {filteredAndSortedHabits.filter((h) => h.daysSinceLastCompletion <= 1).length}
              </p>
              <p className="text-sm text-muted-foreground">Active Today</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">
                {Math.round(
                  filteredAndSortedHabits.reduce((sum, h) => sum + h.weeklyFrequency, 0) /
                    Math.max(filteredAndSortedHabits.length, 1),
                )}
              </p>
              <p className="text-sm text-muted-foreground">Avg Frequency</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold">{habitXPStats.reduce((sum, h) => sum + (h.currentStreak || 0), 0)}</p>
              <p className="text-sm text-muted-foreground">Total Streaks</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Category Sections */}
      <div className="space-y-4">
        {/* Categories with habits */}
        {Array.from(habitsByCategory.grouped.entries()).map(([categoryId, categoryHabits]) => {
          const category = getCategoryById(categoryId)
          const categoryXP = categoryXPStats.find((c) => c.categoryId === categoryId)
          const isCollapsed = collapsedCategories.has(categoryId)

          if (!category) return null

          return (
            <Collapsible key={categoryId} open={!isCollapsed} onOpenChange={() => toggleCategory(categoryId)}>
              <Card>
                <CollapsibleTrigger asChild>
                  <CardHeader className="cursor-pointer hover:bg-muted/50 transition-colors">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-xl">{category.icon}</span>
                        <div>
                          <CardTitle className="text-lg">{category.name}</CardTitle>
                          <CardDescription>
                            {categoryHabits.length} habits • {categoryXP?.totalXP.toLocaleString() || 0} XP
                          </CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {categoryXP && <Badge variant="secondary">Level {categoryXP.level}</Badge>}
                        {isCollapsed ? <ChevronDown className="h-4 w-4" /> : <ChevronUp className="h-4 w-4" />}
                      </div>
                    </div>
                    {categoryXP && !isCollapsed && (
                      <div className="mt-2">
                        <XPProgressBar categoryXP={categoryXP} category={category} size="sm" />
                      </div>
                    )}
                  </CardHeader>
                </CollapsibleTrigger>
                <CollapsibleContent>
                  <CardContent className="pt-0">
                    <div className="space-y-3">{categoryHabits.map(renderHabitCard)}</div>
                  </CardContent>
                </CollapsibleContent>
              </Card>
            </Collapsible>
          )
        })}

        {/* Uncategorized habits */}
        {habitsByCategory.uncategorized.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <div className="w-4 h-4 rounded bg-muted" />
                Uncategorized
              </CardTitle>
              <CardDescription>{habitsByCategory.uncategorized.length} habits without categories</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">{habitsByCategory.uncategorized.map(renderHabitCard)}</div>
            </CardContent>
          </Card>
        )}
      </div>

      {filteredAndSortedHabits.length === 0 && (
        <Card>
          <CardContent className="text-center py-8">
            <p className="text-muted-foreground">No habits match your current filters.</p>
            <Button
              variant="outline"
              onClick={() => {
                setSearchQuery("")
                setFilterStatus("all")
                setFilterCategory("all")
                setFilterTag("all")
              }}
              className="mt-2"
            >
              Clear Filters
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
