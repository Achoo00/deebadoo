// Deebadoo domain types — Spec v2.1 §3
import type { RarityBand } from './cards'

export type DayOfWeek = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun'
export const DAYS: DayOfWeek[] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

export interface HabitFrequency {
  period: 'day' | 'week' | 'month'
  target: number
}

/** Per-period target caps (Spec §3.3, D-27). */
export const TARGET_CAPS: Record<HabitFrequency['period'], { min: number; max: number }> = {
  day: { min: 1, max: 1 },
  week: { min: 1, max: 7 },
  month: { min: 1, max: 28 },
}

export interface InactiveRange {
  from: string // date key
  to: string | null // null = currently archived
}

export interface Habit {
  id: string
  name: string
  categoryIds: string[]
  primaryCategoryId: string | null
  tagIds: string[]
  difficulty: number // integer 1–5
  estimatedTimeMinutes?: number
  frequency: HabitFrequency
  scheduledDays?: DayOfWeek[]
  createdAt: string // ISO timestamp
  archived: boolean
  inactiveRanges: InactiveRange[]
}

export interface Category {
  id: string
  name: string
  color: string
  icon: string
  description?: string
}

export interface Tag {
  id: string
  name: string
  color: string
}

/** date key (YYYY-MM-DD, home timezone) -> habit IDs, no duplicates per date */
export interface CompletionData {
  [date: string]: string[]
}

export interface Settings {
  homeTimezone: string // IANA name
  onboardingCompleted: boolean
  reduceMotion: boolean
  instantOpen?: boolean
  lastExportFilename?: string
}

export interface WalletTransaction {
  id: string
  amount: number
  reason: 'habit-completion' | 'completion-clawback' | 'pack-purchase' | 'battle-pass-reward' | 'daily-login-reward' | 'achievement-reward'
  createdAt: string
}

export interface PackOpening {
  id: string
  bannerId: string
  bundleId?: string
  cardIds: string[]
  openedAt: string
  cost: number
}

export interface CardGameData {
  transactions: WalletTransaction[]
  openedPacks: PackOpening[]
  pityByBanner: Record<string, number>
  starterCardIds: string[]
  seasonCardIds: string[]
  battlePass: BattlePassData
  dailyLogin: DailyLoginData
  craftingTransactions: CraftingTransaction[]
}

export interface CraftingTransaction {
  id: string
  kind: 'dismantle' | 'craft'
  cardId: string
  rarity: RarityBand
  shardAmount: number
  createdAt: string
}

export interface BattlePassData {
  seasonId: string
  xp: number
  claimedTiers: number[]
  earnedCompletionIds: string[]
}

export interface DailyLoginData {
  lastVisitDate: string | null
  streak: number
  bestStreak: number
  lastClaimDate: string | null
}

export interface AppData {
  schemaVersion: 3
  habits: Habit[]
  completions: CompletionData
  categories: Category[]
  tags: Tag[]
  settings: Settings
  cardGame: CardGameData
}

export interface ExportPayload {
  format: 'deebadoo-export'
  version: '2.0' | '3.0'
  exportedAt: string
  metadata: {
    totalHabits: number
    totalCompletions: number
    dateRange: { from: string | null; to: string | null }
  }
  habits: Habit[]
  completions: CompletionData
  categories: Category[]
  tags: Tag[]
  settings?: Settings
  cardGame?: CardGameData
}

export const DEFAULT_CATEGORIES: Array<Omit<Category, 'id'>> = [
  { name: 'Health', color: '#22ffaa', icon: '❤', description: 'Body, sleep, exercise' },
  { name: 'Organization', color: '#33ccff', icon: '▦', description: 'Order, planning, admin' },
  { name: 'Productivity', color: '#ffcc33', icon: '⚡', description: 'Work and output' },
  { name: 'Intelligence', color: '#bb77ff', icon: '🧠', description: 'Learning and reading' },
  { name: 'Creativity', color: '#ff66cc', icon: '🎨', description: 'Making things' },
  { name: 'Social', color: '#ff8855', icon: '💬', description: 'People and connection' },
]

export function uid(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2) + Date.now().toString(36)
}
