// Date-key math (Spec §2). A date key is a YYYY-MM-DD calendar date in the
// user's home timezone. Once a key exists, all arithmetic on it is pure
// calendar math (done here in UTC to avoid any ambient-timezone influence).
import type { DayOfWeek } from './types'
import { DAYS } from './types'

const DAY_MS = 86_400_000

export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d, 12)) // noon UTC: DST-proof
}

export function formatKey(date: Date): string {
  const y = date.getUTCFullYear()
  const m = String(date.getUTCMonth() + 1).padStart(2, '0')
  const d = String(date.getUTCDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export function addDays(key: string, n: number): string {
  return formatKey(new Date(parseKey(key).getTime() + n * DAY_MS))
}

export function diffDays(a: string, b: string): number {
  // days from b to a (a - b)
  return Math.round((parseKey(a).getTime() - parseKey(b).getTime()) / DAY_MS)
}

export function weekdayOf(key: string): DayOfWeek {
  // JS: 0=Sun..6=Sat (UTC) -> our Mon-first list
  const js = parseKey(key).getUTCDay()
  const idx = (js + 6) % 7
  return DAYS[idx]
}

export function startOfWeek(key: string): string {
  const idx = (parseKey(key).getUTCDay() + 6) % 7 // Mon=0
  return addDays(key, -idx)
}

export function startOfMonth(key: string): string {
  return key.slice(0, 8) + '01'
}

export function endOfMonth(key: string): string {
  const d = parseKey(key)
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0, 12))
  return formatKey(last)
}

export function daysInMonth(key: string): number {
  return diffDays(endOfMonth(key), startOfMonth(key)) + 1
}

export interface PeriodRange {
  start: string
  end: string
}

export function periodRange(period: 'day' | 'week' | 'month', key: string): PeriodRange {
  if (period === 'day') return { start: key, end: key }
  if (period === 'week') {
    const s = startOfWeek(key)
    return { start: s, end: addDays(s, 6) }
  }
  return { start: startOfMonth(key), end: endOfMonth(key) }
}

export function prevPeriod(period: 'day' | 'week' | 'month', range: PeriodRange): PeriodRange {
  return periodRange(period, addDays(range.start, -1))
}

export function daysInRange(range: PeriodRange): string[] {
  const out: string[] = []
  const n = diffDays(range.end, range.start)
  for (let i = 0; i <= n; i++) out.push(addDays(range.start, i))
  return out
}

export function rangeDays(from: string, to: string): string[] {
  return daysInRange({ start: from, end: to })
}

/** Today's date key in the given IANA home timezone (Spec §2, D-31). */
export function todayKey(homeTimezone: string, now: Date = new Date()): string {
  try {
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: homeTimezone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(now)
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
    return `${get('year')}-${get('month')}-${get('day')}`
  } catch {
    // Unknown timezone name: fall back to the device's local date.
    const y = now.getFullYear()
    const m = String(now.getMonth() + 1).padStart(2, '0')
    const d = String(now.getDate()).padStart(2, '0')
    return `${y}-${m}-${d}`
  }
}

export function detectedTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'America/Toronto'
  } catch {
    return 'America/Toronto'
  }
}

export const COMMON_TIMEZONES = [
  'America/Toronto',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'America/Vancouver',
  'America/Halifax',
  'UTC',
  'Europe/London',
  'Europe/Paris',
  'Asia/Tokyo',
  'Australia/Sydney',
]

export function prettyDate(key: string): string {
  return parseKey(key).toLocaleDateString('en-CA', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}
