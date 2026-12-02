import { describe, expect, it } from 'vitest'
import type { CompletionData, Habit } from './types'
import {
  cumulativeForLevel,
  currentStreak,
  expectedForRange,
  habitStats,
  levelFromXp,
  longestStreak,
  replay,
  xpForCompletion,
} from './engine'
import { addDays } from './dates'

const TZ = 'America/Toronto'

function habit(partial: Partial<Habit>): Habit {
  return {
    id: 'h1',
    name: 'Test',
    categoryIds: [],
    primaryCategoryId: null,
    tagIds: [],
    difficulty: 1,
    frequency: { period: 'day', target: 1 },
    createdAt: '2026-10-01T12:00:00Z',
    archived: false,
    inactiveRanges: [],
    ...partial,
  }
}

function completionsFor(id: string, dates: string[]): CompletionData {
  const out: CompletionData = {}
  for (const d of dates) out[d] = [id]
  return out
}

describe('XP worked examples (Spec §7.4)', () => {
  it('example 1: first-ever completion, difficulty 2 → 20 XP', () => {
    const h = habit({ difficulty: 2 })
    const c = completionsFor('h1', ['2026-11-30'])
    expect(xpForCompletion(h, c, '2026-11-30', TZ)).toBe(20)
  })

  it('example 2: daily, streak 5, consistency 0.8, difficulty 2 → 59 XP', () => {
    // Created 2026-11-10. Window (28d before Nov 30) active days = Nov 10..29 = 20 expected.
    // Actual in window = 16 (Nov 10–20 plus Nov 25–29) → consistency 0.8.
    // Streak before Nov 30 = Nov 25–29 = 5 (Nov 24 missing). Previous completion Nov 29 → gap 1.
    const h = habit({ difficulty: 2, createdAt: '2026-11-10T12:00:00Z' })
    const dates: string[] = []
    for (let d = '2026-11-10'; d <= '2026-11-20'; d = addDays(d, 1)) dates.push(d)
    for (let d = '2026-11-25'; d <= '2026-11-29'; d = addDays(d, 1)) dates.push(d)
    dates.push('2026-11-30')
    const c = completionsFor('h1', dates)
    expect(xpForCompletion(h, c, '2026-11-30', TZ)).toBe(59)
  })

  it('example 3: comeback capped at 20 days, difficulty 1, 45-day gap → 30 XP', () => {
    const h = habit({ difficulty: 1 })
    const c = completionsFor('h1', ['2026-10-16', '2026-11-30']) // 45 days apart
    expect(xpForCompletion(h, c, '2026-11-30', TZ)).toBe(30)
  })

  it('example 4 (offset factor): first completion on a non-scheduled day pays half', () => {
    // Scheduled Mondays only; 2026-12-01 is a Tuesday → round(20 × 0.5) = 10.
    const h = habit({ difficulty: 2, scheduledDays: ['Mon'] })
    const c = completionsFor('h1', ['2026-12-01'])
    expect(xpForCompletion(h, c, '2026-12-01', TZ)).toBe(10)
    // Same completion on a Monday pays full 20.
    const c2 = completionsFor('h1', ['2026-11-30'])
    expect(xpForCompletion(h, c2, '2026-11-30', TZ)).toBe(20)
  })
})

describe('Expected completions (Spec §6.2)', () => {
  it('scheduled weekly habit: partial week counts scheduled days, not a prorated target', () => {
    const h = habit({
      frequency: { period: 'week', target: 3 },
      scheduledDays: ['Mon', 'Wed', 'Fri'],
    })
    // Full week Mon Nov 2 – Sun Nov 8, 2026 → Mon/Wed/Fri = 3
    expect(expectedForRange(h, '2026-11-02', '2026-11-08', TZ)).toBe(3)
    // Partial Wed Nov 4 – Sun Nov 8 → Wed + Fri = 2 (bug fix: was 3 × 5/7 ≈ 2.14)
    expect(expectedForRange(h, '2026-11-04', '2026-11-08', TZ)).toBe(2)
  })

  it('calculates ranges longer than the previous fixed period limit', () => {
    const h = habit({ createdAt: '1990-01-01T12:00:00Z' })
    expect(expectedForRange(h, '2020-01-01', '2021-12-31', TZ)).toBe(731)
  })
})

describe('Long completion histories', () => {
  it('keeps streak and completion-rate metrics accurate beyond the former guard limits', () => {
    const h = habit({ createdAt: '2000-01-01T12:00:00Z' })
    const dates: string[] = []
    for (let date = '2000-01-01'; date <= '2020-01-01'; date = addDays(date, 1)) {
      dates.push(date)
    }
    const completions = completionsFor(h.id, dates)
    const today = dates[dates.length - 1]

    expect(currentStreak(h, completions, today, TZ)).toBe(dates.length)
    expect(longestStreak(h, completions, today, TZ)).toBe(dates.length)
    expect(habitStats(h, completions, today, TZ).completionRate).toBe(1)
  })

  it('keeps weekly streaks accurate beyond the former period limit', () => {
    const h = habit({
      frequency: { period: 'week', target: 1 },
      createdAt: '2000-01-03T12:00:00Z',
    })
    const dates: string[] = []
    for (let date = '2000-01-03'; date <= '2025-01-06'; date = addDays(date, 7)) {
      dates.push(date)
    }
    const completions = completionsFor(h.id, dates)
    const today = dates[dates.length - 1]

    expect(dates.length).toBeGreaterThan(1200)
    expect(currentStreak(h, completions, today, TZ)).toBe(dates.length)
    expect(longestStreak(h, completions, today, TZ)).toBe(dates.length)
  })

  it('skips a partial first week but counts a week started on its first day', () => {
    const partial = habit({
      frequency: { period: 'week', target: 1 },
      createdAt: '2026-10-01T12:00:00Z',
    })
    const partialCompletions = completionsFor(partial.id, ['2026-10-02', '2026-10-05'])
    expect(currentStreak(partial, partialCompletions, '2026-10-05', TZ)).toBe(1)

    const full = { ...partial, createdAt: '2026-10-05T12:00:00Z' }
    const fullCompletions = completionsFor(full.id, ['2026-10-05', '2026-10-12'])
    expect(currentStreak(full, fullCompletions, '2026-10-12', TZ)).toBe(2)
  })

  it('preserves per-completion XP when replay indexes history by habit', () => {
    const h = habit({
      frequency: { period: 'week', target: 2 },
      scheduledDays: ['Mon', 'Wed'],
      createdAt: '2026-10-01T12:00:00Z',
    })
    const dates = ['2026-10-05', '2026-10-07', '2026-10-12', '2026-10-14', '2026-10-19']
    const completions = completionsFor(h.id, dates)
    const result = replay({
      habits: [h],
      completions,
      settings: { homeTimezone: TZ, onboardingCompleted: true, reduceMotion: false },
    })

    expect(result.perHabit.get(h.id)?.entries).toEqual(
      dates.map((date) => ({ date, xp: xpForCompletion(h, completions, date, TZ) })),
    )
  })
})

describe('Levels (Spec §7.7)', () => {
  it('cumulative table matches the spec', () => {
    expect(cumulativeForLevel(1)).toBe(0)
    expect(cumulativeForLevel(2)).toBe(100)
    expect(cumulativeForLevel(3)).toBe(250)
    expect(cumulativeForLevel(4)).toBe(475)
    expect(cumulativeForLevel(5)).toBe(813)
  })
  it('levelFromXp boundaries', () => {
    expect(levelFromXp(0).level).toBe(1)
    expect(levelFromXp(99).level).toBe(1)
    expect(levelFromXp(100).level).toBe(2)
    expect(levelFromXp(813).level).toBe(5)
  })
})
