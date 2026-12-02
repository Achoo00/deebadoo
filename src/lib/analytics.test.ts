import { describe, expect, it } from 'vitest'
import { analyticsForPeriod } from './analytics'
import type { CompletionData, Habit } from './types'
import { addDays } from './dates'

const TZ = 'America/Toronto'

function habit(partial: Partial<Habit> = {}): Habit {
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
  return Object.fromEntries(dates.map((date) => [date, [id]]))
}

describe('period analytics', () => {
  it('compares this week at the same elapsed point and forecasts against its goal', () => {
    const currentStart = '2026-11-30'
    const pastDates = Array.from({ length: 8 }, (_, index) => {
      const start = addDays(currentStart, -7 * (index + 1))
      return [start, addDays(start, 1)]
    }).flat()
    const dates = [...pastDates, currentStart, addDays(currentStart, 1)]
    const result = analyticsForPeriod(
      [habit()],
      completionsFor('h1', dates),
      'week',
      '2026-12-02',
      TZ,
    )

    expect(result.completed).toBe(2)
    expect(result.goal).toBe(7)
    expect(result.currentRate).toBeCloseTo(2 / 7)
    expect(result.averageRate).toBeCloseTo(2 / 7)
    expect(result.forecastRate).toBeCloseTo(2 / 3)
    expect(result.difference).toBeCloseTo(0)
    expect(result.rows[0].completedDates).toEqual(['2026-11-30', '2026-12-01'])
    expect(result.trend).toHaveLength(9)
    expect(result.trend.at(-1)).toMatchObject({ rate: 2 / 7, isCurrent: true })
    expect(result.trend[0].range.start).toBe('2026-10-05')
  })

  it('leaves a forecast unavailable until a scheduled opportunity has passed', () => {
    const weeklyHabit = habit({
      frequency: { period: 'week', target: 1 },
      scheduledDays: ['Fri'],
    })
    const result = analyticsForPeriod([weeklyHabit], {}, 'week', '2026-12-02', TZ)

    expect(result.currentRate).toBe(0)
    expect(result.forecastRate).toBeNull()
    expect(result.rows[0].forecastRate).toBeNull()
  })

  it('uses the current month range and excludes future-dated completions', () => {
    const result = analyticsForPeriod(
      [habit()],
      completionsFor('h1', ['2026-12-01', '2026-12-03']),
      'month',
      '2026-12-02',
      TZ,
    )

    expect(result.range).toEqual({ start: '2026-12-01', end: '2026-12-31' })
    expect(result.completed).toBe(1)
    expect(result.goal).toBe(31)
    expect(result.rows[0].completedDates).toEqual(['2026-12-01'])
    expect(result.forecastRate).toBeCloseTo(0.5)
  })
})
