export interface XPCalculation {
  baseXP: number
  baseDifficulty: number
  scaledDifficulty: number
  difficultyMultiplier: number
  streakBonus: number
  consistencyBonus: number
  totalXP: number
  daysSinceLastCompletion: number
}

export const XP_CONFIG = {
  BASE_XP: 10,
  STREAK_BONUS_MULTIPLIER: 0.1,
  STREAK_BONUS_CAP: 2.0,
  CONSISTENCY_BONUS_MULTIPLIER: 0.5,
  CONSISTENCY_BONUS_CAP: 1.5,
  LEVEL_XP_BASE: 100,
  LEVEL_XP_MULTIPLIER: 1.5,
  DIFFICULTY_SCALING_FACTOR: 10,
} as const

export function calculateXPForCompletion(
  baseDifficulty: number,
  daysSinceLastCompletion: number,
  streak: number,
  consistencyScore: number,
): XPCalculation {
  const baseXP = XP_CONFIG.BASE_XP

  const scaledDifficulty = baseDifficulty * (1 + daysSinceLastCompletion / XP_CONFIG.DIFFICULTY_SCALING_FACTOR)
  const difficultyMultiplier = scaledDifficulty

  const streakBonus = Math.min(streak * XP_CONFIG.STREAK_BONUS_MULTIPLIER, XP_CONFIG.STREAK_BONUS_CAP)
  const consistencyBonus = Math.min(
    consistencyScore * XP_CONFIG.CONSISTENCY_BONUS_MULTIPLIER,
    XP_CONFIG.CONSISTENCY_BONUS_CAP,
  )

  const totalXP = Math.round(baseXP * difficultyMultiplier * (1 + streakBonus + consistencyBonus))

  return {
    baseXP,
    baseDifficulty,
    scaledDifficulty,
    difficultyMultiplier,
    streakBonus,
    consistencyBonus,
    totalXP,
    daysSinceLastCompletion,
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
