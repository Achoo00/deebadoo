"use client"

import { useEffect, useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Trophy, X, Sparkles } from "lucide-react"
import type { Category } from "@/lib/types"

interface LevelUpNotificationProps {
  categoryId: string
  newLevel: number
  category: Category
  onDismiss: () => void
}

export function LevelUpNotification({ categoryId, newLevel, category, onDismiss }: LevelUpNotificationProps) {
  const [isVisible, setIsVisible] = useState(false)

  useEffect(() => {
    // Trigger animation
    const timer = setTimeout(() => setIsVisible(true), 100)
    return () => clearTimeout(timer)
  }, [])

  const handleDismiss = () => {
    setIsVisible(false)
    setTimeout(onDismiss, 300) // Wait for animation to complete
  }

  return (
    <div className="fixed top-4 right-4 z-50">
      <Card
        className={`
          transition-all duration-300 ease-out transform
          ${isVisible ? "translate-x-0 opacity-100 scale-100" : "translate-x-full opacity-0 scale-95"}
          border-2 shadow-lg
        `}
        style={{ borderColor: category.color }}
      >
        <CardContent className="p-4 relative overflow-hidden">
          {/* Background animation */}
          <div
            className="absolute inset-0 opacity-10 animate-pulse"
            style={{
              background: `linear-gradient(45deg, transparent, ${category.color}, transparent)`,
            }}
          />

          <div className="relative z-10">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <Trophy className="h-5 w-5 text-yellow-500" />
                <span className="font-semibold text-yellow-600">Level Up!</span>
              </div>
              <Button variant="ghost" size="sm" onClick={handleDismiss} className="h-6 w-6 p-0">
                <X className="h-4 w-4" />
              </Button>
            </div>

            <div className="flex items-center gap-3">
              <div className="text-2xl">{category.icon}</div>
              <div>
                <h3 className="font-semibold">{category.name}</h3>
                <p className="text-sm text-muted-foreground">Reached Level {newLevel}!</p>
              </div>
              <Sparkles className="h-6 w-6 text-yellow-500 animate-spin" />
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
