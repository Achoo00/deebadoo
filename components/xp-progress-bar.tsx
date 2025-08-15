"use client"

import { useState, useEffect } from "react"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent } from "@/components/ui/card"
import { Zap, TrendingUp } from "lucide-react"
import type { CategoryXP } from "@/lib/xp-system"
import type { Category } from "@/lib/types"

interface XPProgressBarProps {
  categoryXP: CategoryXP
  category: Category
  showAnimation?: boolean
  size?: "sm" | "md" | "lg"
}

export function XPProgressBar({ categoryXP, category, showAnimation = false, size = "md" }: XPProgressBarProps) {
  const [animatedProgress, setAnimatedProgress] = useState(0)
  const [animatedXP, setAnimatedXP] = useState(0)
  const [isHovered, setIsHovered] = useState(false)

  useEffect(() => {
    if (showAnimation || isHovered) {
      const progressTimer = setTimeout(() => {
        setAnimatedProgress(categoryXP.progress * 100)
      }, 100)

      const xpTimer = setTimeout(() => {
        setAnimatedXP(categoryXP.currentLevelXP)
      }, 200)

      return () => {
        clearTimeout(progressTimer)
        clearTimeout(xpTimer)
      }
    } else {
      setAnimatedProgress(categoryXP.progress * 100)
      setAnimatedXP(categoryXP.currentLevelXP)
    }
  }, [categoryXP.progress, categoryXP.currentLevelXP, showAnimation, isHovered])

  const sizeClasses = {
    sm: "h-2",
    md: "h-3",
    lg: "h-4",
  }

  const cardPadding = {
    sm: "p-3",
    md: "p-4",
    lg: "p-6",
  }

  return (
    <Card
      className="relative overflow-hidden transition-all duration-300 hover:shadow-md cursor-pointer"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <CardContent className={cardPadding[size]}>
        <div className="space-y-3">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg">{category.icon}</span>
              <div>
                <h3 className={`font-semibold ${size === "sm" ? "text-sm" : size === "lg" ? "text-lg" : "text-base"}`}>
                  {category.name}
                </h3>
                {size !== "sm" && (
                  <p className="text-xs text-muted-foreground">
                    {Math.round(animatedXP).toLocaleString()} / {categoryXP.nextLevelXP.toLocaleString()} XP
                  </p>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="secondary" className="font-mono">
                Level {categoryXP.level}
              </Badge>
              {categoryXP.totalXP > 0 && (
                <Badge variant="outline" style={{ borderColor: category.color, color: category.color }}>
                  <Zap className="h-3 w-3 mr-1" />
                  {categoryXP.totalXP.toLocaleString()}
                </Badge>
              )}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="space-y-2">
            <Progress
              value={animatedProgress}
              className={`${sizeClasses[size]} transition-all duration-1000 ease-out`}
              style={{
                backgroundColor: category.color + "20",
              }}
            />

            {size !== "sm" && (
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>{Math.round(categoryXP.progress * 100)}% to next level</span>
                <span>
                  <TrendingUp className="h-3 w-3 inline mr-1" />
                  {(categoryXP.nextLevelXP - categoryXP.currentLevelXP).toLocaleString()} XP needed
                </span>
              </div>
            )}
          </div>
        </div>

        {(showAnimation || isHovered) && (
          <div
            className="absolute inset-0 opacity-10 animate-pulse"
            style={{
              background: `linear-gradient(45deg, transparent, ${category.color}, transparent)`,
            }}
          />
        )}
      </CardContent>
    </Card>
  )
}
