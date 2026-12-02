import { create } from 'zustand'
import type { AppData, Habit } from './types'
import { uid } from './types'
import { loadData, resetData, saveData } from './storage'
import { addDays, periodRange, todayKey } from './dates'
import { applyMerge, applyReplace } from './io'
import type { ExportPayload } from './types'
import { replay } from './engine'
import type { ReplayResult } from './engine'
import {
  COMPLETION_REWARD,
  drawPack,
  hasSecretRare,
  LOB_BANNER_ID,
  PACK_COST,
  SECRET_RARE_PITY_PACKS,
  walletBalance,
} from './cards'
import type { CollectibleCard } from './cards'

/**
 * Architecture note: replay() is a full-history derivation and several
 * components need its result on the same render pass. It is memoized here on
 * the AppData reference — the store replaces `data` immutably on every
 * commit, so a reference change is exactly when a replay must be recomputed.
 */
let replayCache: { data: AppData; rep: ReplayResult } | null = null
export function replayFor(data: AppData): ReplayResult {
  if (replayCache && replayCache.data === data) return replayCache.rep
  const rep = replay(data)
  replayCache = { data, rep }
  return rep
}

interface Store {
  data: AppData
  saveError: boolean
  setData: (d: AppData) => void
  addHabit: (h: Omit<Habit, 'id' | 'createdAt' | 'archived' | 'inactiveRanges'>) => void
  updateHabit: (id: string, patch: Partial<Habit>) => void
  deleteHabit: (id: string) => void
  toggleArchive: (id: string) => void
  toggleCompletion: (habitId: string, date: string) => void
  bulkComplete: (date: string, habitIds: string[]) => void
  openPack: (cards: CollectibleCard[], random?: () => number, bannerId?: string) => void
  addCategory: (name: string, color: string, icon: string, description?: string) => void
  updateCategory: (id: string, patch: Partial<AppData['categories'][number]>) => void
  deleteCategory: (id: string) => void
  addTag: (name: string, color: string) => void
  deleteTag: (id: string) => void
  updateSettings: (patch: Partial<AppData['settings']>) => void
  importReplace: (p: ExportPayload) => void
  importMerge: (p: ExportPayload) => void
  reset: () => void
}

function commit(set: (p: Partial<Store>) => void, data: AppData) {
  set({ data, saveError: !saveData(data) })
}

export const useStore = create<Store>((set, get) => ({
  data: loadData(),
  saveError: false,
  setData: (d) => commit(set, d),

  addHabit: (h) => {
    const habit: Habit = {
      ...h,
      id: uid(),
      createdAt: new Date().toISOString(),
      archived: false,
      inactiveRanges: [],
    }
    commit(set, { ...get().data, habits: [...get().data.habits, habit] })
  },

  updateHabit: (id, patch) => {
    commit(set, {
      ...get().data,
      habits: get().data.habits.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    })
  },

  deleteHabit: (id) => {
    const data = get().data
    const completions: AppData['completions'] = {}
    for (const [date, ids] of Object.entries(data.completions)) {
      const next = ids.filter((x) => x !== id)
      if (next.length) completions[date] = next
    }
    commit(set, { ...data, habits: data.habits.filter((h) => h.id !== id), completions })
  },

  toggleArchive: (id) => {
    const data = get().data
    const today = todayKey(data.settings.homeTimezone)
    const habits = data.habits.map((h) => {
      if (h.id !== id) return h
      if (!h.archived) {
        return { ...h, archived: true, inactiveRanges: [...h.inactiveRanges, { from: today, to: null }] }
      }
      return {
        ...h,
        archived: false,
        inactiveRanges: h.inactiveRanges.map((r) => (r.to === null ? { ...r, to: addDays(today, -1) } : r)),
      }
    })
    commit(set, { ...data, habits })
  },

  toggleCompletion: (habitId, date) => {
    const data = get().data
    const today = todayKey(data.settings.homeTimezone)
    if (date > today) return // future completions not permitted (Spec §2)
    const ids = data.completions[date] ?? []
    const removing = ids.includes(habitId)
    const next = removing ? ids.filter((x) => x !== habitId) : [...ids, habitId]
    const completions = { ...data.completions }
    if (next.length) completions[date] = next
    else delete completions[date]
    const rewardId = `completion:${habitId}:${date}`
    const shouldReward =
      !removing &&
      data.habits.some((habit) => habit.id === habitId) &&
      !data.cardGame.transactions.some((transaction) => transaction.id === rewardId)
    commit(set, {
      ...data,
      completions,
      cardGame: shouldReward
        ? {
            ...data.cardGame,
            transactions: [
              ...data.cardGame.transactions,
              { id: rewardId, amount: COMPLETION_REWARD, reason: 'habit-completion', createdAt: new Date().toISOString() },
            ],
          }
        : data.cardGame,
    })
  },

  bulkComplete: (date, habitIds) => {
    const data = get().data
    const today = todayKey(data.settings.homeTimezone)
    if (date > today) return
    const setIds = new Set(data.completions[date] ?? [])
    const newlyAdded = [...new Set(habitIds)].filter((id) => !setIds.has(id))
    newlyAdded.forEach((id) => setIds.add(id))
    const knownHabits = new Set(data.habits.map((habit) => habit.id))
    const existingTransactions = new Set(data.cardGame.transactions.map((transaction) => transaction.id))
    const rewards = newlyAdded
      .filter((id) => knownHabits.has(id) && !existingTransactions.has(`completion:${id}:${date}`))
      .map((id) => ({
        id: `completion:${id}:${date}`,
        amount: COMPLETION_REWARD,
        reason: 'habit-completion' as const,
        createdAt: new Date().toISOString(),
      }))
    commit(set, {
      ...data,
      completions: { ...data.completions, [date]: [...setIds] },
      cardGame: rewards.length
        ? { ...data.cardGame, transactions: [...data.cardGame.transactions, ...rewards] }
        : data.cardGame,
    })
  },

  openPack: (cards, random, bannerId = LOB_BANNER_ID) => {
    const data = get().data
    if (walletBalance(data.cardGame.transactions) < PACK_COST) {
      throw new Error(`You need ${PACK_COST} Duel Points to open this pack.`)
    }
    const missedSecretRare = data.cardGame.pityByBanner?.[bannerId] ?? 0
    const guaranteed = missedSecretRare >= SECRET_RARE_PITY_PACKS - 1
    const drawn = drawPack(cards, random, guaranteed)
    const id = uid()
    const openedAt = new Date().toISOString()
    const pityByBanner = {
      ...data.cardGame.pityByBanner,
      [bannerId]: hasSecretRare(drawn) ? 0 : Math.min(missedSecretRare + 1, SECRET_RARE_PITY_PACKS - 1),
    }
    commit(set, {
      ...data,
      cardGame: {
        ...data.cardGame,
        transactions: [
          ...data.cardGame.transactions,
          { id: `pack:${id}`, amount: -PACK_COST, reason: 'pack-purchase', createdAt: openedAt },
        ],
        openedPacks: [
          ...data.cardGame.openedPacks,
          { id, bannerId, cardIds: drawn.map((card) => card.id), openedAt, cost: PACK_COST },
        ],
        pityByBanner,
      },
    })
  },

  addCategory: (name, color, icon, description) => {
    commit(set, {
      ...get().data,
      categories: [...get().data.categories, { id: uid(), name, color, icon, description }],
    })
  },
  updateCategory: (id, patch) => {
    commit(set, {
      ...get().data,
      categories: get().data.categories.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    })
  },
  deleteCategory: (id) => {
    const data = get().data
    commit(set, {
      ...data,
      categories: data.categories.filter((c) => c.id !== id),
      habits: data.habits.map((h) => ({
        ...h,
        categoryIds: h.categoryIds.filter((x) => x !== id),
        primaryCategoryId: h.primaryCategoryId === id ? null : h.primaryCategoryId,
      })),
    })
  },
  addTag: (name, color) => {
    commit(set, { ...get().data, tags: [...get().data.tags, { id: uid(), name, color }] })
  },
  deleteTag: (id) => {
    const data = get().data
    commit(set, {
      ...data,
      tags: data.tags.filter((t) => t.id !== id),
      habits: data.habits.map((h) => ({ ...h, tagIds: h.tagIds.filter((x) => x !== id) })),
    })
  },

  updateSettings: (patch) => {
    commit(set, { ...get().data, settings: { ...get().data.settings, ...patch } })
  },
  importReplace: (p) => commit(set, applyReplace(get().data, p)),
  importMerge: (p) => commit(set, applyMerge(get().data, p)),
  reset: () => set({ data: resetData(), saveError: false }),
}))

export { periodRange }
