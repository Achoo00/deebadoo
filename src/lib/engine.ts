// Derived-data engine (Spec §3.7, §6, §7, §8). XP and statistics are ALWAYS
// derived by replay from habits + completions; nothing here is persisted.
import type { AppData, CompletionData, Habit } from './types'
import {
  addDays,
  diffDays,
  endOfMonth,
  periodRange,
  prevPeriod,
  startOfMonth,
  todayKey,
  weekdayOf,
  type PeriodRange,
} from './dates'

export function createdKey(habit: Habit, homeTimezone: string): string {
  return todayKey(homeTimezone, new Date(habit.createdAt))
}

export function completionDates(habit: Habit, completions: CompletionData): string[] {
  return Object.keys(completions)
    .filter((k) => completions[k]?.includes(habit.id))
    .sort()
}

export function isInactiveDay(habit: Habit, key: string): boolean {
  return habit.inactiveRanges.some((r) => key >= r.from && (r.to === null || key <= r.to))
}

function isScheduledDay(habit: Habit, key: string): boolean {
  if (!habit.scheduledDays) return true
  return habit.scheduledDays.includes(weekdayOf(key))
}

/** Effective target for a specific period (Spec §3.3: monthly + scheduled = derived). */
export function effectiveTarget(habit: Habit, range: PeriodRange): number {
  if (habit.scheduledDays && habit.frequency.period === 'month') {
    let n = 0
    const total = diffDays(range.end, range.start)
    for (let i = 0; i <= total; i++) if (isScheduledDay(habit, addDays(range.start, i))) n++
    return Math.max(1, n)
  }
  return habit.frequency.target
}

function isFirstPeriod(habit: Habit, range: PeriodRange, homeTimezone: string): boolean {
  const ck = createdKey(habit, homeTimezone)
  const first = periodRange(habit.frequency.period, ck)
  return first.start === range.start
}

/** True when the first period should be skipped (habit created after its first day). */
function firstPeriodSkipped(habit: Habit, range: PeriodRange, homeTimezone: string): boolean {
  if (!isFirstPeriod(habit, range, homeTimezone)) return false
  return createdKey(habit, homeTimezone) !== range.start
}

function periodFullyInactive(habit: Habit, range: PeriodRange): boolean {
  const total = diffDays(range.end, range.start)
  for (let i = 0; i <= total; i++) if (!isInactiveDay(habit, addDays(range.start, i))) return false
  return true
}

export function countInRange(habit: Habit, completions: CompletionData, range: PeriodRange): number {
  let n = 0
  const total = diffDays(range.end, range.start)
  for (let i = 0; i <= total; i++) {
    if (completions[addDays(range.start, i)]?.includes(habit.id)) n++
  }
  return n
}

export function periodMet(habit: Habit, completions: CompletionData, range: PeriodRange): boolean {
  return countInRange(habit, completions, range) >= effectiveTarget(habit, range)
}

/** The single expected-completions function (Spec §6.2). */
export function expectedForRange(
  habit: Habit,
  from: string,
  to: string,
  homeTimezone: string,
): number {
  if (to < from) return 0
  const period = habit.frequency.period
  const ck = createdKey(habit, homeTimezone)
  let total = 0
  let range = periodRange(period, from)
  for (let guard = 0; guard < 600; guard++) {
    if (range.start > to) break
    if (!firstPeriodSkipped(habit, range, homeTimezone)) {
      const oStart = range.start < from ? from : range.start
      const oEnd = range.end > to ? to : range.end
      // active, post-creation days in the overlap
      const span = diffDays(oEnd, oStart)
      let activeDays: string[] = []
      for (let i = 0; i <= span; i++) {
        const d = addDays(oStart, i)
        if (d >= ck && !isInactiveDay(habit, d)) activeDays.push(d)
      }
      if (activeDays.length > 0) {
        if (habit.scheduledDays) {
          // Schedule-aware for every period: expected = scheduled days in the
          // overlap (for a full week this equals target; for a full month it
          // equals the derived target). Prorating by all active days would
          // overstate expectation for partial weeks.
          total += activeDays.filter((d) => isScheduledDay(habit, d)).length
        } else {
          const periodDays = diffDays(range.end, range.start) + 1
          total += effectiveTarget(habit, range) * (activeDays.length / periodDays)
        }
      }
    }
    range = periodRange(period, addDays(range.end, 1))
  }
  return total
}

// ---------- Streaks (Spec §6.3) ----------

function dailyWalk(
  habit: Habit,
  dateSet: Set<string>,
  fromKey: string,
): number {
  let count = 0
  let key = fromKey
  for (let guard = 0; guard < 3700; guard++) {
    if (isInactiveDay(habit, key) || (habit.scheduledDays && !isScheduledDay(habit, key))) {
      key = addDays(key, -1)
      continue
    }
    if (dateSet.has(key)) {
      count++
      key = addDays(key, -1)
    } else break
  }
  return count
}

function walkPrevPeriods(
  habit: Habit,
  completions: CompletionData,
  startRange: PeriodRange,
  homeTimezone: string,
): number {
  let count = 0
  let range = startRange
  for (let guard = 0; guard < 1200; guard++) {
    if (isFirstPeriod(habit, range, homeTimezone)) break // first period: neither counts nor breaks; nothing before it
    if (periodFullyInactive(habit, range)) {
      range = prevPeriod(habit.frequency.period, range)
      continue
    }
    if (periodMet(habit, completions, range)) {
      count++
      range = prevPeriod(habit.frequency.period, range)
    } else break
  }
  return count
}

/** Period streak as it stood immediately before a completion on date d (Spec §7.2). */
export function streakBefore(
  habit: Habit,
  completions: CompletionData,
  d: string,
  homeTimezone: string,
): number {
  const dateSet = new Set(completionDates(habit, completions))
  if (habit.frequency.period === 'day') {
    return dailyWalk(habit, dateSet, addDays(d, -1))
  }
  const cur = periodRange(habit.frequency.period, d)
  return walkPrevPeriods(habit, completions, prevPeriod(habit.frequency.period, cur), homeTimezone)
}

export function currentStreak(
  habit: Habit,
  completions: CompletionData,
  today: string,
  homeTimezone: string,
): number {
  const dateSet = new Set(completionDates(habit, completions))
  if (habit.frequency.period === 'day') {
    const start = dateSet.has(today) ? today : addDays(today, -1)
    return dailyWalk(habit, dateSet, start)
  }
  const cur = periodRange(habit.frequency.period, today)
  const base = walkPrevPeriods(
    habit,
    completions,
    prevPeriod(habit.frequency.period, cur),
    homeTimezone,
  )
  return periodMet(habit, completions, cur) ? base + 1 : base
}

export function longestStreak(
  habit: Habit,
  completions: CompletionData,
  today: string,
  homeTimezone: string,
): number {
  const period = habit.frequency.period
  let range = periodRange(period, createdKey(habit, homeTimezone))
  const last = periodRange(period, today)
  let best = 0
  let run = 0
  const guardMax = period === 'day' ? 6000 : 1200 // days: ~16 years of periods
  for (let guard = 0; guard < guardMax; guard++) {
    if (range.start > last.start) break
    const skippable =
      firstPeriodSkipped(habit, range, homeTimezone) || periodFullyInactive(habit, range)
    if (!skippable) {
      if (periodMet(habit, completions, range)) {
        run++
        best = Math.max(best, run)
      } else if (range.start !== last.start) {
        run = 0
      }
    }
    range = periodRange(period, addDays(range.end, 1))
  }
  return best
}

// ---------- XP (Spec §7) ----------

export const XP = {
  base: 10,
  streakPerUnit: 0.1,
  streakCap: 2.0,
  consistencyFactor: 1.5,
  consistencyCap: 1.5,
  comebackPerDay: 0.1,
  comebackCapDays: 20,
  offsetFactor: 0.5,
  levelBase: 100,
  levelGrowth: 1.5,
}

export function consistencyScore(
  habit: Habit,
  completions: CompletionData,
  d: string,
  homeTimezone: string,
): number {
  const from = addDays(d, -28)
  const to = addDays(d, -1)
  const expected = expectedForRange(habit, from, to, homeTimezone)
  if (expected <= 0) return 0
  let actual = 0
  for (let i = 0; i < 28; i++) {
    if (completions[addDays(from, i)]?.includes(habit.id)) actual++
  }
  return Math.min(1, actual / expected)
}

export function xpForCompletion(
  habit: Habit,
  completions: CompletionData,
  d: string,
  homeTimezone: string,
): number {
  const dates = completionDates(habit, completions).filter((x) => x < d)
  const prev = dates[dates.length - 1]
  const daysSince = prev ? diffDays(d, prev) : 0
  // scaled difficulty = difficulty × (1 + min(daysSince, 20) / 10)  (Spec §7.3)
  const scaled = habit.difficulty * (1 + Math.min(daysSince, XP.comebackCapDays) / 10)
  const streakBonus = Math.min(
    XP.streakPerUnit * streakBefore(habit, completions, d, homeTimezone),
    XP.streakCap,
  )
  const consistencyBonus = Math.min(
    XP.consistencyFactor * consistencyScore(habit, completions, d, homeTimezone),
    XP.consistencyCap,
  )
  const offset =
    habit.scheduledDays && !isScheduledDay(habit, d) ? XP.offsetFactor : 1
  return Math.round(XP.base * scaled * (1 + streakBonus + consistencyBonus) * offset)
}

export interface HabitXp {
  total: number
  entries: Array<{ date: string; xp: number }>
}

export interface ReplayResult {
  perHabit: Map<string, HabitXp>
  perCategory: Map<string, number> // category id, or 'uncategorized'
  overall: number
}

export function replay(data: Pick<AppData, 'habits' | 'completions' | 'settings'>): ReplayResult {
  const tz = data.settings.homeTimezone
  const perHabit = new Map<string, HabitXp>()
  const perCategory = new Map<string, number>()
  let overall = 0
  for (const habit of data.habits) {
    const dates = completionDates(habit, data.completions)
    const entries = dates.map((d) => ({ date: d, xp: xpForCompletion(habit, data.completions, d, tz) }))
    const total = entries.reduce((s, e) => s + e.xp, 0)
    perHabit.set(habit.id, { total, entries })
    const catKey = habit.primaryCategoryId ?? 'uncategorized'
    perCategory.set(catKey, (perCategory.get(catKey) ?? 0) + total)
    overall += total
  }
  return { perHabit, perCategory, overall }
}

// ---------- Levels (Spec §7.7) ----------

export function levelCost(level: number): number {
  return Math.round(XP.levelBase * Math.pow(XP.levelGrowth, level - 1))
}

export function cumulativeForLevel(level: number): number {
  let sum = 0
  for (let l = 1; l < level; l++) sum += levelCost(l)
  return sum
}

export interface LevelInfo {
  level: number
  intoLevel: number
  costOfNext: number
  progress: number // 0..1
}

export function levelFromXp(xp: number): LevelInfo {
  let level = 1
  while (cumulativeForLevel(level + 1) <= xp) level++
  const intoLevel = xp - cumulativeForLevel(level)
  const costOfNext = levelCost(level)
  return { level, intoLevel, costOfNext, progress: costOfNext ? intoLevel / costOfNext : 0 }
}

// ---------- Per-habit statistics (Spec §8) ----------

export interface HabitStats {
  totalCompletions: number
  completionsThisMonth: number
  daysSinceLast: number | null
  lastCompletionDate: string | null
  currentStreak: number
  longestStreak: number
  completionRate: number | null // 0..1
}

export function habitStats(
  habit: Habit,
  completions: CompletionData,
  today: string,
  homeTimezone: string,
): HabitStats {
  const dates = completionDates(habit, completions)
  const monthStart = startOfMonth(today)
  const monthEnd = endOfMonth(today)
  const last = dates[dates.length - 1] ?? null

  // completion rate over elapsed periods (current period excluded, §8)
  const period = habit.frequency.period
  let elapsed = 0
  let met = 0
  let range = periodRange(period, createdKey(habit, homeTimezone))
  const current = periodRange(period, today)
  const guardMax = period === 'day' ? 6000 : 1200
  for (let guard = 0; guard < guardMax; guard++) {
    if (range.start >= current.start) break
    const skippable =
      firstPeriodSkipped(habit, range, homeTimezone) || periodFullyInactive(habit, range)
    if (!skippable) {
      elapsed++
      if (periodMet(habit, completions, range)) met++
    }
    range = periodRange(period, addDays(range.end, 1))
  }

  return {
    totalCompletions: dates.length,
    completionsThisMonth: dates.filter((d) => d >= monthStart && d <= monthEnd).length,
    daysSinceLast: last ? diffDays(today, last) : null,
    lastCompletionDate: last,
    currentStreak: currentStreak(habit, completions, today, homeTimezone),
    longestStreak: longestStreak(habit, completions, today, homeTimezone),
    completionRate: elapsed > 0 ? met / elapsed : null,
  }
}
