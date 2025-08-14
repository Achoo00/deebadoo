"use client"

import type { ReactNode } from "react"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { HelpCircle, Info } from "lucide-react"

interface TooltipHelpProps {
  content: ReactNode
  children?: ReactNode
  side?: "top" | "right" | "bottom" | "left"
  className?: string
  showIcon?: boolean
  iconSize?: "sm" | "md" | "lg"
}

export function TooltipHelp({
  content,
  children,
  side = "top",
  className = "",
  showIcon = true,
  iconSize = "sm",
}: TooltipHelpProps) {
  const iconSizes = {
    sm: "h-3 w-3",
    md: "h-4 w-4",
    lg: "h-5 w-5",
  }

  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {children || (
            <button
              className={`inline-flex items-center text-muted-foreground hover:text-foreground transition-colors ${className}`}
              aria-label="Help information"
            >
              {showIcon && <HelpCircle className={iconSizes[iconSize]} />}
            </button>
          )}
        </TooltipTrigger>
        <TooltipContent side={side} className="max-w-xs">
          {content}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

export function InfoTooltip({ content, children, side = "top", className = "" }: TooltipHelpProps) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          {children || (
            <Info className={`h-3 w-3 text-muted-foreground hover:text-foreground transition-colors ${className}`} />
          )}
        </TooltipTrigger>
        <TooltipContent side={side} className="max-w-xs">
          {content}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  )
}

// Pre-built tooltip content for common help topics
export const TOOLTIP_CONTENT = {
  XP_CALCULATION: (
    <div className="space-y-2">
      <p className="font-medium">XP Calculation Formula:</p>
      <p className="text-sm">XP = Base XP × Difficulty × (1 + Streak Bonus + Consistency Bonus)</p>
      <ul className="text-xs space-y-1">
        <li>• Base XP: 10 points</li>
        <li>• Difficulty: Scales with days since last completion</li>
        <li>• Streak Bonus: +10% per day (max 200%)</li>
        <li>• Consistency Bonus: Up to +150% for regular completion</li>
      </ul>
    </div>
  ),

  DIFFICULTY_SCALING: (
    <div className="space-y-2">
      <p className="font-medium">Difficulty Scaling:</p>
      <p className="text-sm">difficulty = base_difficulty × (1 + days_since_last_completion ÷ 10)</p>
      <p className="text-xs">The longer you wait, the more XP you earn when you complete the habit!</p>
    </div>
  ),

  CATEGORY_LEVELS: (
    <div className="space-y-2">
      <p className="font-medium">Category Levels:</p>
      <p className="text-sm">Each category levels up independently based on XP earned from habits in that category.</p>
      <p className="text-xs">Level requirements increase exponentially: Level 1 = 100 XP, Level 2 = 150 XP, etc.</p>
    </div>
  ),

  RADAR_CHART: (
    <div className="space-y-2">
      <p className="font-medium">Category Strength Radar:</p>
      <p className="text-sm">Shows your balanced development across all six life categories.</p>
      <p className="text-xs">A balanced shape indicates well-rounded habit completion across all areas.</p>
    </div>
  ),

  HEATMAP_CALENDAR: (
    <div className="space-y-2">
      <p className="font-medium">Heatmap Calendar:</p>
      <p className="text-sm">Visual representation of your daily habit completion intensity.</p>
      <ul className="text-xs space-y-1">
        <li>• Light colors = Few completions</li>
        <li>• Dark colors = Many completions</li>
        <li>• Click dates to see details</li>
      </ul>
    </div>
  ),

  COMPLETION_RATE: (
    <div className="space-y-2">
      <p className="font-medium">Completion Rate:</p>
      <p className="text-sm">Percentage of expected habit completions you've achieved.</p>
      <p className="text-xs">Based on your habit frequency settings and time period.</p>
    </div>
  ),

  CONSISTENCY_SCORE: (
    <div className="space-y-2">
      <p className="font-medium">Consistency Score:</p>
      <p className="text-sm">Measures how regularly you complete habits over time.</p>
      <p className="text-xs">Higher scores indicate more predictable, sustainable habit patterns.</p>
    </div>
  ),
}
