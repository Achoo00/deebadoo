import { differenceInDays, parseISO, isWithinInterval } from "date-fns"
import type { HabitData, HabitCategoryMapping } from "./types"

export interface XPCalculation {
  baseXP: number
  difficultyMultiplier: number
  streakBonus: number
  consistencyBonus: number
  totalXP: number
}

export interface CategoryXP {
  categoryId: string
  totalXP: number
  level: number
  currentLevelXP: number
  nextLevelXP: number
  progress: number
}

export interface HabitXPStats {
  habitName: string
  categoryId?: string
  totalXP: number
  averageXPPerCompletion: number
  lastCompletionXP: XPCalculation
  currentStreak: number
  longestStreak: number
  consistencyScore: number
}

// XP Constants
export const XP_CONFIG = {
  BASE_XP: 10,
  DIFFICULTY_MULTIPLIER_BASE: 0.5,
  DIFFICULTY_MULTIPLIER_SCALE: 0.1,
  STREAK_BONUS_MULTIPLIER: 0.1,
  STREAK_BONUS_CAP: 2.0,
  CONSISTENCY_BONUS_MULTIPLIER: 0.2,
  CONSISTENCY_BONUS_CAP: 1.5,
  LEVEL_XP_BASE: 100,
  LEVEL_XP_MULTIPLIER: 1.5,
}

export function calculateXPForCompletion(difficulty: number, streak: number, consistencyScore: number): XPCalculation {
  const baseXP = XP_CONFIG.BASE_XP
  const difficultyMultiplier = XP_CONFIG.DIFFICULTY_MULTIPLIER_BASE + difficulty * XP_CONFIG.DIFFICULTY_MULTIPLIER_SCALE

  // Streak bonus: +10% per day up to 200%
  const streakBonus = Math.min(streak * XP_CONFIG.STREAK_BONUS_MULTIPLIER, XP_CONFIG.STREAK_BONUS_CAP)

  // Consistency bonus: based on how regularly the habit is performed
  const consistencyBonus = Math.min(
    consistencyScore * XP_CONFIG.CONSISTENCY_BONUS_MULTIPLIER,
    XP_CONFIG.CONSISTENCY_BONUS_CAP,
  )

  const totalXP = Math.round(baseXP * difficultyMultiplier * (1 + streakBonus + consistencyBonus))

  return {
    baseXP,
    difficultyMultiplier,
    streakBonus,
    consistencyBonus,
    totalXP,
  }
}

export function calculateRequiredXPForLevel(level: number): number {
  return Math.round(XP_CONFIG.LEVEL_XP_BASE * Math.pow(XP_CONFIG.LEVEL_XP_MULTIPLIER, level - 1))
}

export function calculateLevelFromXP(totalXP: number): {
  level: number
  currentLevelXP: number
  nextLevelXP: number
  progress: number
} {
  let level = 1
  let accumulatedXP = 0

  while (true) {
    const requiredXP = calculateRequiredXPForLevel(level)
    if (accumulatedXP + requiredXP > totalXP) {
      break
    }
    accumulatedXP += requiredXP
    level++
  }

  const currentLevelXP = totalXP - accumulatedXP
  const nextLevelXP = calculateRequiredXPForLevel(level)
  const progress = currentLevelXP / nextLevelXP

  return { level, currentLevelXP, nextLevelXP, progress }
}

export function calculateStreakForHabit(habitName: string, habitData: HabitData): { current: number; longest: number } {
  const dates = Object.keys(habitData)
    .filter((date) => habitData[date].includes(habitName))
    .map((date) => parseISO(date))
    .sort((a, b) => b.getTime() - a.getTime()) // Most recent first

  if (dates.length === 0) return { current: 0, longest: 0 }

  let currentStreak = 0
  let longestStreak = 0
  let tempStreak = 0

  const today = new Date()
  let expectedDate = today

  // Calculate current streak (from today backwards)
  for (const date of dates) {
    const daysDiff = differenceInDays(expectedDate, date)

    if (daysDiff === 0) {
      currentStreak++
      tempStreak++
      expectedDate = new Date(expectedDate.getTime() - 24 * 60 * 60 * 1000) // Previous day
    } else if (daysDiff === 1 && currentStreak === 0) {
      // Allow for yesterday if today hasn't been completed yet
      currentStreak++
      tempStreak++
      expectedDate = new Date(expectedDate.getTime() - 24 * 60 * 60 * 1000)
    } else {
      break
    }
  }

  // Calculate longest streak
  const allDates = dates.sort((a, b) => a.getTime() - b.getTime()) // Chronological order
  tempStreak = 1
  longestStreak = 1

  for (let i = 1; i < allDates.length; i++) {
    const daysDiff = differenceInDays(allDates[i], allDates[i - 1])

    if (daysDiff === 1) {
      tempStreak++
      longestStreak = Math.max(longestStreak, tempStreak)
    } else {
      tempStreak = 1
    }
  }

  return { current: currentStreak, longest: Math.max(longestStreak, currentStreak) }
}

export function calculateConsistencyScore(habitName: string, habitData: HabitData): number {
  const completionDates = Object.keys(habitData)
    .filter((date) => habitData[date].includes(habitName))
    .map((date) => parseISO(date))

  if (completionDates.length === 0) return 0

  const sortedDates = completionDates.sort((a, b) => a.getTime() - b.getTime())
  const firstDate = sortedDates[0]
  const lastDate = sortedDates[sortedDates.length - 1]
  const totalDays = differenceInDays(lastDate, firstDate) + 1

  if (totalDays === 0) return 1

  // Calculate weekly consistency
  const weeks = Math.ceil(totalDays / 7)
  let consistentWeeks = 0

  for (let i = 0; i < weeks; i++) {
    const weekStart = new Date(firstDate.getTime() + i * 7 * 24 * 60 * 60 * 1000)
    const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000)

    const completionsInWeek = completionDates.filter((date) =>
      isWithinInterval(date, { start: weekStart, end: weekEnd }),
    ).length

    if (completionsInWeek >= 2) {
      // At least 2 completions per week for consistency
      consistentWeeks++
    }
  }

  return weeks > 0 ? consistentWeeks / weeks : 0
}

export function calculateHabitXPStats(
  habitName: string,
  habitData: HabitData,
  mapping: HabitCategoryMapping,
): HabitXPStats {
  const completions = Object.keys(habitData).filter((date) => habitData[date].includes(habitName)).length
  const streaks = calculateStreakForHabit(habitName, habitData)
  const consistencyScore = calculateConsistencyScore(habitName, habitData)

  const lastCompletionXP = calculateXPForCompletion(mapping.difficulty, streaks.current, consistencyScore)
  const averageXPPerCompletion = lastCompletionXP.totalXP // Simplified for now
  const totalXP = completions * averageXPPerCompletion

  return {
    habitName,
    categoryId: mapping.primaryCategoryId,
    totalXP,
    averageXPPerCompletion,
    lastCompletionXP,
    currentStreak: streaks.current,
    longestStreak: streaks.longest,
    consistencyScore,
  }
}

export function calculateCategoryXP(categoryId: string, habitXPStats: HabitXPStats[]): CategoryXP {
  const categoryHabits = habitXPStats.filter((habit) => habit.categoryId === categoryId)
  const totalXP = categoryHabits.reduce((sum, habit) => sum + habit.totalXP, 0)

  const levelInfo = calculateLevelFromXP(totalXP)

  return {
    categoryId,
    totalXP,
    ...levelInfo,
  }
}
