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
  const cached = createdKeyCache.get(habit)?.get(homeTimezone)
  if (cached?.createdAt === habit.createdAt) return cached.key
  const key = todayKey(homeTimezone, new Date(habit.createdAt))
  const timezones = createdKeyCache.get(habit) ?? new Map()
  timezones.set(homeTimezone, { createdAt: habit.createdAt, key })
  createdKeyCache.set(habit, timezones)
  return key
}

const createdKeyCache = new WeakMap<Habit, Map<string, { createdAt: string; key: string }>>()

// Store commits replace completion objects immutably, so reference-keyed indexes stay valid.
const completionDateIndexCache = new WeakMap<CompletionData, Map<string, string[]>>()

function completionDateIndex(completions: CompletionData): Map<string, string[]> {
  const cached = completionDateIndexCache.get(completions)
  if (cached) return cached

  const byHabit = new Map<string, string[]>()
  for (const date of Object.keys(completions).sort()) {
    for (const id of new Set(completions[date] ?? [])) {
      const dates = byHabit.get(id) ?? []
      dates.push(date)
      byHabit.set(id, dates)
    }
  }
  completionDateIndexCache.set(completions, byHabit)
  return byHabit
}

export function completionDates(habit: Habit, completions: CompletionData): string[] {
  return [...(completionDateIndex(completions).get(habit.id) ?? [])]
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
  while (range.start <= to) {
    if (!firstPeriodSkipped(habit, range, homeTimezone)) {
      const oStart = range.start < from ? from : range.start
      const oEnd = range.end > to ? to : range.end
      // active, post-creation days in the overlap
      const span = diffDays(oEnd, oStart)
      let activeDays = 0
      let scheduledActiveDays = 0
      for (let i = 0; i <= span; i++) {
        const d = addDays(oStart, i)
        if (d >= ck && !isInactiveDay(habit, d)) {
          activeDays++
          if (habit.scheduledDays && isScheduledDay(habit, d)) scheduledActiveDays++
        }
      }
      if (activeDays > 0) {
        if (habit.scheduledDays) {
          // Schedule-aware for every period: expected = scheduled days in the
          // overlap (for a full week this equals target; for a full month it
          // equals the derived target). Prorating by all active days would
          // overstate expectation for partial weeks.
          total += scheduledActiveDays
        } else {
          const periodDays = diffDays(range.end, range.start) + 1
          total += effectiveTarget(habit, range) * (activeDays / periodDays)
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
  homeTimezone: string,
): number {
  let count = 0
  let key = fromKey
  const firstKey = createdKey(habit, homeTimezone)
  while (key >= firstKey) {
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
  const firstRange = periodRange(habit.frequency.period, createdKey(habit, homeTimezone))
  while (range.start >= firstRange.start) {
    if (firstPeriodSkipped(habit, range, homeTimezone)) break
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
    return dailyWalk(habit, dateSet, addDays(d, -1), homeTimezone)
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
    return dailyWalk(habit, dateSet, start, homeTimezone)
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
  while (range.start <= last.start) {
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
  return xpForCompletionFromHistory(
    habit,
    completions,
    d,
    homeTimezone,
    prev,
    streakBefore(habit, completions, d, homeTimezone),
  )
}

function xpForCompletionFromHistory(
  habit: Habit,
  completions: CompletionData,
  d: string,
  homeTimezone: string,
  previousDate: string | undefined,
  previousStreak: number,
): number {
  const daysSince = previousDate ? diffDays(d, previousDate) : 0
  // scaled difficulty = difficulty × (1 + min(daysSince, 20) / 10)  (Spec §7.3)
  const scaled = habit.difficulty * (1 + Math.min(daysSince, XP.comebackCapDays) / 10)
  const streakBonus = Math.min(
    XP.streakPerUnit * previousStreak,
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

function streaksBeforeDates(
  habit: Habit,
  completions: CompletionData,
  dates: string[],
  homeTimezone: string,
): Map<string, number> {
  const before = new Map<string, number>()
  if (dates.length === 0) return before

  if (habit.frequency.period === 'day') {
    const dateSet = new Set(dates)
    let run = 0
    for (let key = dates[0]; key <= dates[dates.length - 1]; key = addDays(key, 1)) {
      const completed = dateSet.has(key)
      if (completed) before.set(key, run)
      if (isInactiveDay(habit, key) || (habit.scheduledDays && !isScheduledDay(habit, key))) continue
      run = completed ? run + 1 : 0
    }
    return before
  }

  let dateIndex = 0
  let run = 0
  let range = periodRange(habit.frequency.period, dates[0])
  const last = periodRange(habit.frequency.period, dates[dates.length - 1])
  while (range.start <= last.start) {
    while (dateIndex < dates.length && dates[dateIndex] <= range.end) {
      before.set(dates[dateIndex], run)
      dateIndex++
    }
    if (!firstPeriodSkipped(habit, range, homeTimezone) && !periodFullyInactive(habit, range)) {
      run = periodMet(habit, completions, range) ? run + 1 : 0
    }
    range = periodRange(habit.frequency.period, addDays(range.end, 1))
  }
  return before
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
  const datesByHabit = completionDateIndex(data.completions)
  for (const habit of data.habits) {
    const dates = datesByHabit.get(habit.id) ?? []
    const streaks = streaksBeforeDates(habit, data.completions, dates, tz)
    const entries = dates.map((d, index) => ({
      date: d,
      xp: xpForCompletionFromHistory(
        habit,
        data.completions,
        d,
        tz,
        dates[index - 1],
        streaks.get(d) ?? 0,
      ),
    }))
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
  while (range.start < current.start) {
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
