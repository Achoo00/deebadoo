"use client"

import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ChevronLeft, ChevronRight, Search } from "lucide-react"
import { useState, useMemo } from "react"
import type { HabitStats } from "@/lib/types"
import { useOptimizedHabitStats, usePaginatedData } from "@/hooks/use-performance-optimization"

interface HabitStatsTableProps {
  stats: HabitStats[]
}

export function HabitStatsTable({ stats }: HabitStatsTableProps) {
  const [searchTerm, setSearchTerm] = useState("")
  const [sortBy, setSortBy] = useState<"name" | "completions" | "frequency" | "recent">("completions")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")

  const filteredStats = useOptimizedHabitStats(stats, searchTerm)

  const sortedStats = useMemo(() => {
    const sorted = [...filteredStats].sort((a, b) => {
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
        case "recent":
          comparison = a.daysSinceLastCompletion - b.daysSinceLastCompletion
          break
      }

      return sortOrder === "desc" ? -comparison : comparison
    })

    return sorted
  }, [filteredStats, sortBy, sortOrder])

  const {
    data: paginatedStats,
    currentPage,
    totalPages,
    goToPage,
    hasNextPage,
    hasPrevPage,
  } = usePaginatedData(sortedStats, 20)

  const getDaysSinceBadgeVariant = (days: number) => {
    if (days === 0) return "default"
    if (days <= 3) return "secondary"
    if (days <= 7) return "outline"
    return "destructive"
  }

  const getFrequencyColor = (frequency: number) => {
    if (frequency >= 5) return "text-green-600 dark:text-green-400"
    if (frequency >= 3) return "text-yellow-600 dark:text-yellow-400"
    if (frequency >= 1) return "text-orange-600 dark:text-orange-400"
    return "text-red-600 dark:text-red-400"
  }

  const handleSort = (column: typeof sortBy) => {
    if (sortBy === column) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc")
    } else {
      setSortBy(column)
      setSortOrder("desc")
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground h-4 w-4" />
          <Input
            placeholder="Search habits..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>

        <div className="flex gap-2">
          <Select value={sortBy} onValueChange={(value: typeof sortBy) => setSortBy(value)}>
            <SelectTrigger className="w-40">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="name">Name</SelectItem>
              <SelectItem value="completions">Completions</SelectItem>
              <SelectItem value="frequency">Frequency</SelectItem>
              <SelectItem value="recent">Most Recent</SelectItem>
            </SelectContent>
          </Select>

          <Button variant="outline" size="sm" onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}>
            {sortOrder === "asc" ? "↑" : "↓"}
          </Button>
        </div>
      </div>

      <div className="rounded-md border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="font-semibold cursor-pointer hover:bg-muted/50" onClick={() => handleSort("name")}>
                Habit {sortBy === "name" && (sortOrder === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="text-center font-semibold cursor-pointer hover:bg-muted/50"
                onClick={() => handleSort("completions")}
              >
                Total Completions {sortBy === "completions" && (sortOrder === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="text-center font-semibold cursor-pointer hover:bg-muted/50"
                onClick={() => handleSort("frequency")}
              >
                Weekly Frequency {sortBy === "frequency" && (sortOrder === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead
                className="text-center font-semibold cursor-pointer hover:bg-muted/50"
                onClick={() => handleSort("recent")}
              >
                Days Since Last {sortBy === "recent" && (sortOrder === "asc" ? "↑" : "↓")}
              </TableHead>
              <TableHead className="text-center font-semibold">This Month</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {paginatedStats.map((habit) => (
              <TableRow key={habit.habitName} className="hover:bg-muted/50">
                <TableCell className="font-medium">{habit.habitName}</TableCell>
                <TableCell className="text-center">
                  <Badge variant="secondary" className="font-mono">
                    {habit.totalCompletions}
                  </Badge>
                </TableCell>
                <TableCell className="text-center">
                  <span className={`font-mono font-semibold ${getFrequencyColor(habit.weeklyFrequency)}`}>
                    {habit.weeklyFrequency.toFixed(1)}x
                  </span>
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant={getDaysSinceBadgeVariant(habit.daysSinceLastCompletion)} className="font-mono">
                    {habit.daysSinceLastCompletion === 0 ? "Today" : `${habit.daysSinceLastCompletion}d`}
                  </Badge>
                </TableCell>
                <TableCell className="text-center">
                  <Badge variant="outline" className="font-mono">
                    {habit.completionsThisMonth}
                  </Badge>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            Showing {(currentPage - 1) * 20 + 1} to {Math.min(currentPage * 20, sortedStats.length)} of{" "}
            {sortedStats.length} habits
          </p>

          <div className="flex items-center space-x-2">
            <Button variant="outline" size="sm" onClick={() => goToPage(currentPage - 1)} disabled={!hasPrevPage}>
              <ChevronLeft className="h-4 w-4" />
              Previous
            </Button>

            <span className="text-sm">
              Page {currentPage} of {totalPages}
            </span>

            <Button variant="outline" size="sm" onClick={() => goToPage(currentPage + 1)} disabled={!hasNextPage}>
              Next
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  )
}
