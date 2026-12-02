// Persistence (Spec §13): localStorage behind a repository-style module.
// UI code never touches localStorage directly.
import type { AppData } from './types'
import { DEFAULT_CATEGORIES, uid } from './types'
import { detectedTimezone } from './dates'
import { LOB_BANNER_ID, SECRET_RARE_PITY_PACKS } from './cards'
import { SAMPLE_CARD_IDS } from './sampleCards'

export const STORAGE_KEY = 'habit-tracker:v3:data'
const LEGACY_STORAGE_KEY = 'habit-tracker:v2:data'
const CORRUPT_KEY = 'habit-tracker:v3:corrupt-backup'

export function defaultData(): AppData {
  return {
    schemaVersion: 3,
    habits: [],
    completions: {},
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c, id: uid() })),
    tags: [],
    cardGame: { transactions: [], openedPacks: [], pityByBanner: {}, starterCardIds: [...SAMPLE_CARD_IDS] },
    settings: {
      homeTimezone: detectedTimezone(),
      onboardingCompleted: false,
      reduceMotion: false,
    },
  }
}

export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
    if (!raw) return defaultData()
    const parsed = JSON.parse(raw) as Partial<AppData>
    if (![2, 3].includes(parsed.schemaVersion ?? 0) || !Array.isArray(parsed.habits)) {
      localStorage.setItem(CORRUPT_KEY, raw)
      return defaultData()
    }
    // Fill any missing fields from defaults for forward tolerance.
    const d = defaultData()
    const migrated: AppData = {
      ...d,
      ...parsed,
      schemaVersion: 3,
      settings: { ...d.settings, ...parsed.settings },
      tags: parsed.tags ?? [],
      completions: parsed.completions ?? {},
      categories: parsed.categories?.length ? parsed.categories : d.categories,
      cardGame: {
        transactions: Array.isArray(parsed.cardGame?.transactions) ? parsed.cardGame.transactions : [],
        openedPacks: Array.isArray(parsed.cardGame?.openedPacks)
          ? parsed.cardGame.openedPacks.map((pack) => ({
              ...pack,
              bannerId: typeof pack.bannerId === 'string' ? pack.bannerId : LOB_BANNER_ID,
            }))
          : [],
        pityByBanner: normalizePity(parsed.cardGame?.pityByBanner),
        starterCardIds: parsed.cardGame
          ? normalizeStarterCardIds(parsed.cardGame.starterCardIds)
          : [],
      },
    }
    const pityNeedsMigration = JSON.stringify(parsed.cardGame?.pityByBanner ?? {}) !== JSON.stringify(migrated.cardGame.pityByBanner)
    const starterCardsNeedMigration = JSON.stringify(parsed.cardGame?.starterCardIds ?? [])
      !== JSON.stringify(migrated.cardGame.starterCardIds)
    const packsNeedMigration = migrated.cardGame.openedPacks.some((pack, index) =>
      parsed.cardGame?.openedPacks?.[index]?.bannerId !== pack.bannerId,
    )
    if (parsed.schemaVersion !== 3 || !parsed.cardGame || pityNeedsMigration || starterCardsNeedMigration || packsNeedMigration || raw !== localStorage.getItem(STORAGE_KEY)) {
      saveData(migrated)
    }
    return migrated
  } catch {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_STORAGE_KEY)
      if (raw) localStorage.setItem(CORRUPT_KEY, raw)
    } catch { /* ignore */ }
    return defaultData()
  }
}

function normalizeStarterCardIds(value: unknown): string[] {
  if (!Array.isArray(value)) return []
  return value.filter((id): id is string => typeof id === 'string' && id.length > 0)
}

function normalizePity(value: unknown): Record<string, number> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return {}
  return Object.fromEntries(
    Object.entries(value).filter(
      ([bannerId, misses]) => bannerId.length > 0
        && /^[a-z0-9-]+$/.test(bannerId)
        && Number.isInteger(misses)
        && typeof misses === 'number'
        && misses >= 0
        && misses < SECRET_RARE_PITY_PACKS,
    ),
  ) as Record<string, number>
}

export function saveData(data: AppData): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false // quota etc. — caller surfaces a warning (Spec §13.2)
  }
}

export function resetData(): AppData {
  const keys: string[] = []
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i)
    if (k && k.startsWith('habit-tracker:')) keys.push(k)
  }
  keys.forEach((k) => localStorage.removeItem(k))
  const d = defaultData()
  saveData(d)
  return d
}
