import type { DailyLoginData } from './types'
import { addDays, diffDays } from './dates'

export const DAILY_LOGIN_REWARD_DAYS = [100, 150, 200, 250, 300, 300, 300]

export function normalizeDailyLogin(value: DailyLoginData | undefined): DailyLoginData {
  return {
    lastVisitDate: typeof value?.lastVisitDate === 'string' ? value.lastVisitDate : null,
    streak: Number.isInteger(value?.streak) && (value?.streak ?? 0) >= 0 ? value!.streak : 0,
    bestStreak: Number.isInteger(value?.bestStreak) && (value?.bestStreak ?? 0) >= 0
      ? Math.max(value!.bestStreak, value?.streak ?? 0)
      : value?.streak ?? 0,
    lastClaimDate: typeof value?.lastClaimDate === 'string' ? value.lastClaimDate : null,
  }
}

export function dailyLoginReward(streak: number): number {
  if (streak <= 0) return DAILY_LOGIN_REWARD_DAYS[0]
  return DAILY_LOGIN_REWARD_DAYS[Math.min(streak - 1, DAILY_LOGIN_REWARD_DAYS.length - 1)]
}

export function dailyLoginStatus(login: DailyLoginData, today: string) {
  const normalized = normalizeDailyLogin(login)
  if (normalized.lastClaimDate === today) {
    return {
      claimed: true,
      streak: normalized.streak,
      nextStreak: normalized.streak,
      reward: dailyLoginReward(normalized.streak),
    }
  }

  const consecutive =
    normalized.lastClaimDate !== null &&
    diffDays(today, normalized.lastClaimDate) === 1
  const streak = consecutive ? normalized.streak : 0
  const nextStreak = streak + 1
  return {
    claimed: false,
    streak,
    nextStreak,
    reward: dailyLoginReward(nextStreak),
  }
}

export function nextConsecutiveLogin(login: DailyLoginData, today: string): DailyLoginData {
  const status = dailyLoginStatus(login, today)
  if (status.claimed) return normalizeDailyLogin(login)
  return {
    lastVisitDate: today,
    streak: status.nextStreak,
    bestStreak: Math.max(normalizeDailyLogin(login).bestStreak, status.nextStreak),
    lastClaimDate: today,
  }
}

export function canClaimDailyLogin(login: DailyLoginData, today: string): boolean {
  return dailyLoginStatus(login, today).claimed === false
}
