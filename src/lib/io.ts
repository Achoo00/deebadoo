// Import / export (Spec §10). Validation is all-or-nothing; merge never deletes.
import { z } from 'zod'
import type { AppData, ExportPayload, Habit } from './types'
import { TARGET_CAPS, uid } from './types'
import { todayKey } from './dates'
import { collectionCounts, LOB_BANNER_ID, SECRET_RARE_PITY_PACKS, walletBalance } from './cards'
import { normalizeBattlePass, seasonIdForDate } from './battlePass'
import { normalizeDailyLogin } from './dailyLogin'

export function buildExport(data: AppData): ExportPayload {
  const dates = Object.keys(data.completions).sort()
  const totalCompletions = Object.values(data.completions).reduce((s, a) => s + a.length, 0)
  return {
    format: 'deebadoo-export',
    version: '3.0',
    exportedAt: new Date().toISOString(),
    metadata: {
      totalHabits: data.habits.length,
      totalCompletions,
      dateRange: { from: dates[0] ?? null, to: dates[dates.length - 1] ?? null },
    },
    habits: data.habits,
    completions: data.completions,
    categories: data.categories,
    tags: data.tags,
    settings: data.settings,
    cardGame: data.cardGame,
  }
}

export function exportFilename(data: AppData): string {
  return `deebadoo-export-${todayKey(data.settings.homeTimezone)}.json`
}

export function downloadExport(data: AppData): string {
  const payload = buildExport(data)
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const name = exportFilename(data)
  a.href = url
  a.download = name
  a.click()
  URL.revokeObjectURL(url)
  return name
}

const habitSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(80),
  categoryIds: z.array(z.string()).default([]),
  primaryCategoryId: z.string().nullable().default(null),
  tagIds: z.array(z.string()).default([]),
  difficulty: z.number().int().min(1).max(5),
  estimatedTimeMinutes: z.number().int().min(1).max(1440).optional(),
  frequency: z.object({
    period: z.enum(['day', 'week', 'month']),
    target: z.number().int().min(1).max(31),
  }),
  scheduledDays: z.array(z.enum(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])).optional(),
  createdAt: z.string(),
  archived: z.boolean().default(false),
  inactiveRanges: z
    .array(z.object({ from: z.string(), to: z.string().nullable() }))
    .default([]),
})

const payloadSchema = z.object({
  format: z.literal('deebadoo-export').optional(),
  version: z.enum(['2.0', '3.0']),
  habits: z.array(habitSchema),
  completions: z.record(z.string(), z.array(z.string())),
  categories: z.array(
    z.object({
      id: z.string(),
      name: z.string().min(1).max(40),
      color: z.string(),
      icon: z.string(),
      description: z.string().max(200).optional(),
    }),
  ),
  tags: z
    .array(z.object({ id: z.string(), name: z.string().min(1).max(40), color: z.string() }))
    .default([]),
  settings: z.unknown().optional(),
  cardGame: z.object({
    transactions: z.array(z.object({
      id: z.string().min(1),
      amount: z.number().int(),
      reason: z.enum(['habit-completion', 'completion-clawback', 'pack-purchase', 'battle-pass-reward', 'daily-login-reward', 'achievement-reward']),
      createdAt: z.string(),
    })),
    openedPacks: z.array(z.object({
      id: z.string().min(1),
      bannerId: z.string().regex(/^[a-z0-9-]+$/).default(LOB_BANNER_ID),
      bundleId: z.string().min(1).optional(),
      cardIds: z.array(z.string().min(1)),
      openedAt: z.string(),
      cost: z.number().int().nonnegative(),
    })),
    pityByBanner: z.record(z.string().regex(/^[a-z0-9-]+$/), z.number().int().min(0).max(SECRET_RARE_PITY_PACKS - 1)).default({}),
    starterCardIds: z.array(z.string().min(1)).default([]),
    seasonCardIds: z.array(z.string().min(1)).default([]),
    battlePass: z.object({
      seasonId: z.string().regex(/^\d{4}-\d{2}$/),
      xp: z.number().int().min(0),
      claimedTiers: z.array(z.number().int().min(1).max(30)).default([]),
      earnedCompletionIds: z.array(z.string().min(1)).default([]),
    }).optional(),
    dailyLogin: z.object({
      lastVisitDate: z.string().nullable(),
      streak: z.number().int().min(0),
      bestStreak: z.number().int().min(0).default(0),
      lastClaimDate: z.string().nullable(),
    }).optional(),
    craftingTransactions: z.array(z.object({
      id: z.string().min(1),
      kind: z.enum(['dismantle', 'craft']),
      cardId: z.string().min(1),
      rarity: z.enum(['Common', 'Rare', 'Super Rare', 'Ultra Rare', 'Secret Rare']),
      shardAmount: z.number().int().positive(),
      createdAt: z.string(),
    })).default([]),
  }).optional(),
})

export interface ImportPreview {
  payload: ExportPayload
  conflicts: string[]
  rejected: string[]
  counts: {
    habits: number
    categories: number
    tags: number
    completions: number
    duelPoints: number
    openedPacks: number
    cardCopies: number
  }
  migratedLegacy: boolean
}

export function parseImport(text: string, data: AppData): ImportPreview {
  if (text.length > 10 * 1024 * 1024) throw new Error('File is larger than 10 MB.')
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('File is not valid JSON.')
  }
  const obj = raw as Record<string, unknown>

  // Legacy v1 migration: name-keyed completions, no habits array (Spec §10.5).
  if (!Array.isArray(obj.habits)) {
    const legacyData = (obj.data ?? obj.completions) as Record<string, string[]> | undefined
    if (legacyData && typeof legacyData === 'object') {
      const names = new Set<string>()
      Object.values(legacyData).forEach((arr) => Array.isArray(arr) && arr.forEach((n) => names.add(n)))
      const tz = data.settings.homeTimezone
      const habits: Habit[] = [...names].map((name) => ({
        id: uid(),
        name,
        categoryIds: [],
        primaryCategoryId: null,
        tagIds: [],
        difficulty: 1,
        frequency: { period: 'day', target: 1 },
        createdAt: new Date().toISOString(),
        archived: false,
        inactiveRanges: [],
      }))
      const byName = new Map(habits.map((h) => [h.name, h.id]))
      const completions: Record<string, string[]> = {}
      Object.entries(legacyData).forEach(([date, arr]) => {
        completions[date] = [...new Set(arr.map((n) => byName.get(n)).filter(Boolean) as string[])]
      })
      const payload: ExportPayload = {
        format: 'deebadoo-export',
        version: '2.0',
        exportedAt: new Date().toISOString(),
        metadata: {
          totalHabits: habits.length,
          totalCompletions: Object.values(completions).reduce((s, a) => s + a.length, 0),
          dateRange: {
            from: Object.keys(completions).sort()[0] ?? null,
            to: Object.keys(completions).sort().pop() ?? null,
          },
        },
        habits,
        completions,
        categories: data.categories,
        tags: [],
      }
      void tz
      return {
        payload,
        conflicts: [],
        rejected: [],
        counts: {
          habits: habits.length,
          categories: 0,
          tags: 0,
          completions: payload.metadata.totalCompletions,
          duelPoints: 0,
          openedPacks: 0,
          cardCopies: 0,
        },
        migratedLegacy: true,
      }
    }
    throw new Error('Unrecognized file: no habits found.')
  }

  const parsed = payloadSchema.safeParse(raw)
  if (!parsed.success) {
    throw new Error('Invalid export file: ' + parsed.error.issues[0]?.message)
  }
  if (parsed.data.habits.length > 500) throw new Error('Too many habits (limit 500).')
  const totalCompletions = Object.values(parsed.data.completions).reduce((s, a) => s + a.length, 0)
  if (totalCompletions > 100_000) throw new Error('Too many completions (limit 100,000).')

  const rejected: string[] = []
  const dedupeById = <T extends { id: string }>(items: T[], label: string): T[] => {
    const unique = new Map<string, T>()
    for (const item of items) if (!unique.has(item.id)) unique.set(item.id, item)
    if (unique.size !== items.length) rejected.push(`${items.length - unique.size} duplicate ${label} record(s) — ignored`)
    return [...unique.values()]
  }
  const importedCardGame = parsed.data.cardGame ? {
    ...parsed.data.cardGame,
    transactions: dedupeById(parsed.data.cardGame.transactions, 'wallet transaction'),
    openedPacks: dedupeById(parsed.data.cardGame.openedPacks, 'pack'),
    craftingTransactions: dedupeById(parsed.data.cardGame.craftingTransactions ?? [], 'crafting transaction'),
  } : undefined
  const today = todayKey(data.settings.homeTimezone)
  const completions: Record<string, string[]> = {}
  for (const [date, ids] of Object.entries(parsed.data.completions)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      rejected.push(`Invalid date key "${date}" — skipped`)
      continue
    }
    if (date > today) {
      rejected.push(`Future-dated completions on ${date} — rejected (Spec §2)`)
      continue
    }
    completions[date] = [...new Set(ids)]
  }
  const habits: Habit[] = []
  for (const h of parsed.data.habits) {
    const cap = TARGET_CAPS[h.frequency.period]
    if (h.frequency.target < cap.min || h.frequency.target > cap.max) {
      rejected.push(`Habit "${h.name}": target ${h.frequency.target} outside ${cap.min}–${cap.max} for ${h.frequency.period} — habit rejected`)
      continue
    }
    habits.push(h as Habit)
  }

  // Drop completions that reference habits not in the file (orphans would
  // otherwise inflate the heatmap and metadata counts while earning no XP).
  const knownIds = new Set(habits.map((h) => h.id))
  let orphans = 0
  for (const date of Object.keys(completions)) {
    const kept = completions[date].filter((id) => knownIds.has(id))
    orphans += completions[date].length - kept.length
    if (kept.length) completions[date] = kept
    else delete completions[date]
  }
  if (orphans > 0) rejected.push(`${orphans} completion(s) referenced unknown habits — dropped`)

  const conflicts: string[] = []
  for (const h of habits) {
    const byName = data.habits.find(
      (e) => e.id !== h.id && e.name.toLowerCase() === h.name.toLowerCase(),
    )
    if (byName) conflicts.push(`Habit "${h.name}" matches an existing habit by name (different ID) — on merge, its configuration overwrites the existing one; completions are kept.`)
  }

  const payload: ExportPayload = {
    format: 'deebadoo-export',
    version: parsed.data.version,
    exportedAt: new Date().toISOString(),
    metadata: {
      totalHabits: habits.length,
      totalCompletions: Object.values(completions).reduce((s, a) => s + a.length, 0),
      dateRange: { from: Object.keys(completions).sort()[0] ?? null, to: Object.keys(completions).sort().pop() ?? null },
    },
    habits,
    completions,
    categories: parsed.data.categories,
    tags: parsed.data.tags,
    settings: parsed.data.settings as ExportPayload['settings'],
    cardGame: importedCardGame ? {
      ...importedCardGame,
      seasonCardIds: importedCardGame.seasonCardIds ?? [],
      battlePass: normalizeBattlePass(
        importedCardGame.battlePass,
        seasonIdForDate(todayKey(data.settings.homeTimezone)),
      ),
      dailyLogin: normalizeDailyLogin(importedCardGame.dailyLogin),
      craftingTransactions: importedCardGame.craftingTransactions ?? [],
    } : undefined,
  }
  return {
    payload,
    conflicts,
    rejected,
    counts: {
      habits: habits.length,
      categories: payload.categories.length,
      tags: payload.tags.length,
      completions: payload.metadata.totalCompletions,
      duelPoints: walletBalance(payload.cardGame?.transactions ?? []),
      openedPacks: payload.cardGame?.openedPacks.length ?? 0,
      cardCopies: Object.values(collectionCounts(
        payload.cardGame?.openedPacks ?? [],
        payload.cardGame?.starterCardIds ?? [],
        payload.cardGame?.seasonCardIds ?? [],
        payload.cardGame?.craftingTransactions ?? [],
      )).reduce((sum, count) => sum + count, 0),
    },
    migratedLegacy: false,
  }
}

/** Replace: all application data is replaced by the payload (Spec §10.4). */
export function applyReplace(current: AppData, payload: ExportPayload): AppData {
  const seasonId = seasonIdForDate(todayKey(payload.settings?.homeTimezone ?? current.settings.homeTimezone))
  return {
    schemaVersion: 3,
    habits: payload.habits,
    completions: payload.completions,
    categories: payload.categories.length ? payload.categories : current.categories,
    tags: payload.tags,
    settings: payload.settings ? { ...current.settings, ...payload.settings } : current.settings,
    cardGame: payload.cardGame
      ? {
          ...payload.cardGame,
          seasonCardIds: payload.cardGame.seasonCardIds ?? [],
          battlePass: normalizeBattlePass(payload.cardGame.battlePass, seasonId),
          dailyLogin: normalizeDailyLogin(payload.cardGame.dailyLogin),
          craftingTransactions: payload.cardGame.craftingTransactions ?? [],
        }
      : {
          transactions: [],
          openedPacks: [],
          pityByBanner: {},
          starterCardIds: [],
          seasonCardIds: [],
          battlePass: normalizeBattlePass(undefined, seasonId),
          dailyLogin: normalizeDailyLogin(undefined),
          craftingTransactions: [],
        },
  }
}

/** Merge: never deletes; completions union; config conflicts per preview (Spec §10.4). */
export function applyMerge(current: AppData, payload: ExportPayload): AppData {
  const categories = [...current.categories]
  const catIdMap = new Map<string, string>()
  for (const c of payload.categories) {
    const byId = categories.find((x) => x.id === c.id)
    if (byId) { catIdMap.set(c.id, c.id); continue }
    const byName = categories.find((x) => x.name.toLowerCase() === c.name.toLowerCase())
    if (byName) { catIdMap.set(c.id, byName.id); continue }
    categories.push(c)
    catIdMap.set(c.id, c.id)
  }
  const tags = [...current.tags]
  const tagIdMap = new Map<string, string>()
  for (const t of payload.tags) {
    const byId = tags.find((x) => x.id === t.id)
    if (byId) { tagIdMap.set(t.id, t.id); continue }
    const byName = tags.find((x) => x.name.toLowerCase() === t.name.toLowerCase())
    if (byName) { tagIdMap.set(t.id, byName.id); continue }
    tags.push(t)
    tagIdMap.set(t.id, t.id)
  }

  const habits = [...current.habits]
  const habitIdMap = new Map<string, string>()
  for (const h of payload.habits) {
    const remapped: Habit = {
      ...h,
      categoryIds: h.categoryIds.map((id) => catIdMap.get(id) ?? id).filter((id) => categories.some((c) => c.id === id)),
      tagIds: h.tagIds.map((id) => tagIdMap.get(id) ?? id).filter((id) => tags.some((t) => t.id === id)),
    }
    remapped.primaryCategoryId =
      h.primaryCategoryId && remapped.categoryIds.includes(catIdMap.get(h.primaryCategoryId) ?? h.primaryCategoryId)
        ? (catIdMap.get(h.primaryCategoryId) ?? h.primaryCategoryId)
        : remapped.primaryCategoryId && remapped.categoryIds.includes(remapped.primaryCategoryId)
          ? remapped.primaryCategoryId
          : null
    const byId = habits.findIndex((x) => x.id === h.id)
    if (byId >= 0) {
      habits[byId] = remapped
      habitIdMap.set(h.id, h.id)
      continue
    }
    const byName = habits.findIndex((x) => x.name.toLowerCase() === h.name.toLowerCase())
    if (byName >= 0) {
      const existingId = habits[byName].id
      habits[byName] = { ...remapped, id: existingId }
      habitIdMap.set(h.id, existingId)
      continue
    }
    habits.push(remapped)
    habitIdMap.set(h.id, h.id)
  }

  const completions: Record<string, string[]> = {}
  for (const [date, ids] of Object.entries(current.completions)) completions[date] = [...ids]
  for (const [date, ids] of Object.entries(payload.completions)) {
    const set = new Set(completions[date] ?? [])
    ids.forEach((id) => set.add(habitIdMap.get(id) ?? id))
    completions[date] = [...set].filter((id) => habits.some((h) => h.id === id))
  }

  const transactions = new Map(current.cardGame.transactions.map((transaction) => [transaction.id, transaction]))
  for (const transaction of payload.cardGame?.transactions ?? []) {
    if (!transactions.has(transaction.id)) transactions.set(transaction.id, transaction)
  }
  const openedPacks = new Map(current.cardGame.openedPacks.map((pack) => [pack.id, pack]))
  for (const pack of payload.cardGame?.openedPacks ?? []) {
    if (!openedPacks.has(pack.id)) openedPacks.set(pack.id, pack)
  }
  const craftingTransactions = new Map((current.cardGame.craftingTransactions ?? []).map((transaction) => [transaction.id, transaction]))
  for (const transaction of payload.cardGame?.craftingTransactions ?? []) {
    if (!craftingTransactions.has(transaction.id)) craftingTransactions.set(transaction.id, transaction)
  }
  const pityByBanner = { ...(current.cardGame.pityByBanner ?? {}) }
  for (const [bannerId, misses] of Object.entries(payload.cardGame?.pityByBanner ?? {})) {
    pityByBanner[bannerId] = Math.max(pityByBanner[bannerId] ?? 0, misses)
  }
  const starterCardIds = [...new Set([
    ...current.cardGame.starterCardIds,
    ...(payload.cardGame?.starterCardIds ?? []),
  ])]
  const seasonCardIds = [...new Set([
    ...(current.cardGame.seasonCardIds ?? []),
    ...(payload.cardGame?.seasonCardIds ?? []),
  ])]
  const seasonId = seasonIdForDate(todayKey(current.settings.homeTimezone))
  const currentPass = normalizeBattlePass(current.cardGame.battlePass, seasonId)
  const importedPass = normalizeBattlePass(payload.cardGame?.battlePass, seasonId)
  const battlePass = {
    ...currentPass,
    xp: Math.max(currentPass.xp, importedPass.xp),
    claimedTiers: [...new Set([...currentPass.claimedTiers, ...importedPass.claimedTiers])].sort((a, b) => a - b),
    earnedCompletionIds: [...new Set([...currentPass.earnedCompletionIds, ...importedPass.earnedCompletionIds])],
  }
  const currentLogin = normalizeDailyLogin(current.cardGame.dailyLogin)
  const importedLogin = normalizeDailyLogin(payload.cardGame?.dailyLogin)
  const latestLogin = !importedLogin.lastClaimDate ||
    (currentLogin.lastClaimDate && currentLogin.lastClaimDate > importedLogin.lastClaimDate)
      ? currentLogin
      : importedLogin
  const dailyLogin = { ...latestLogin, bestStreak: Math.max(currentLogin.bestStreak, importedLogin.bestStreak) }

  return {
    ...current,
    habits,
    completions,
    categories,
    tags,
    cardGame: {
      transactions: [...transactions.values()],
      openedPacks: [...openedPacks.values()],
      pityByBanner,
      starterCardIds,
      seasonCardIds,
      battlePass,
      dailyLogin,
      craftingTransactions: [...craftingTransactions.values()],
    },
  }
}
