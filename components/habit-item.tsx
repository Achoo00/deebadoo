// components/habit-item.tsx
"use client"

import { Button } from "@/components/ui/button"
import { Check, Loader2 } from "lucide-react"

interface HabitItemProps {
  habitName: string
  isCompleted: boolean
  isLoading: boolean
  onToggle: () => void
}

export function HabitItem({ habitName, isCompleted, isLoading, onToggle }: HabitItemProps) {
  return (
    <div className="flex items-center p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
      <Button
        variant={isCompleted ? "default" : "outline"}
        size="sm"
        onClick={onToggle}
        disabled={isLoading}
        className={`flex items-center gap-2 flex-1 justify-start ${
          isCompleted 
            ? "bg-green-500 hover:bg-green-600" 
            : "hover:bg-gray-200 dark:hover:bg-gray-700"
        }`}
      >
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Check className="h-4 w-4" />
        )}
        <span>{habitName}</span>
      </Button>
    </div>
  )
}