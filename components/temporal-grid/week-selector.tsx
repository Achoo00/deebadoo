"use client"
import { Button } from "@/components/ui/button"
import { ChevronLeft, ChevronRight, Calendar } from "lucide-react"
import { formatWeekRange, getPreviousWeek, getNextWeek, getCurrentWeekStart, isSameWeekCustom } from "@/lib/date-utils"

interface WeekSelectorProps {
  currentWeek: Date
  onWeekChange: (week: Date) => void
}

export function WeekSelector({ currentWeek, onWeekChange }: WeekSelectorProps) {
  const isCurrentWeek = isSameWeekCustom(currentWeek, new Date())

  return (
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => onWeekChange(getPreviousWeek(currentWeek))}
          className="cyberpunk-button"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <div className="text-center min-w-[200px]">
          <h3 className="text-lg font-semibold futuristic-font text-primary">{formatWeekRange(currentWeek)}</h3>
          {isCurrentWeek && <p className="text-xs text-accent terminal-font">CURRENT WEEK</p>}
        </div>

        <Button
          variant="outline"
          size="sm"
          onClick={() => onWeekChange(getNextWeek(currentWeek))}
          className="cyberpunk-button"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      <Button
        variant="secondary"
        size="sm"
        onClick={() => onWeekChange(getCurrentWeekStart())}
        disabled={isCurrentWeek}
        className="cyberpunk-button"
      >
        <Calendar className="h-4 w-4 mr-2" />
        Current Week
      </Button>
    </div>
  )
}
