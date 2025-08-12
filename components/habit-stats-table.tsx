import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import type { HabitStats } from "@/lib/types"

interface HabitStatsTableProps {
  stats: HabitStats[]
}

export function HabitStatsTable({ stats }: HabitStatsTableProps) {
  // Sort habits by total completions (descending)
  const sortedStats = [...stats].sort((a, b) => b.totalCompletions - a.totalCompletions)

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

  return (
    <div className="rounded-md border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="font-semibold">Habit</TableHead>
            <TableHead className="text-center font-semibold">Total Completions</TableHead>
            <TableHead className="text-center font-semibold">Weekly Frequency</TableHead>
            <TableHead className="text-center font-semibold">Days Since Last</TableHead>
            <TableHead className="text-center font-semibold">This Month</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {sortedStats.map((habit) => (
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
  )
}
