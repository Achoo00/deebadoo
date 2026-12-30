import { create } from 'zustand'
import type { AppData, Habit, WalletTransaction } from './types'
import { uid } from './types'
import { loadData, resetData, saveData } from './storage'
import { addDays, periodRange, todayKey } from './dates'
import { applyMerge, applyReplace } from './io'
import type { ExportPayload } from './types'
import { replay } from './engine'
import type { ReplayResult } from './engine'
import {
  completionReward,
  drawPack,
  hasSecretRare,
  hasSuperRarePlus,
  LOB_BANNER_ID,
  PACK_COST,
  PACK_SIZE,
  TEN_PACK_COST,
  TEN_PACK_COUNT,
  SECRET_RARE_PITY_PACKS,
  walletBalance,
  collectionCounts,
  rarityBand,
} from './cards'
import type { CollectibleCard } from './cards'
import {
  BATTLE_PASS_COMPLETION_XP,
  battlePassTiers,
  normalizeBattlePass,
  seasonIdForDate,
  SEASON_CARD_ID,
} from './battlePass'
import { dailyLoginStatus, normalizeDailyLogin } from './dailyLogin'
import { achievementProgress, achievementRewardTransaction } from './achievements'
import { CRAFTING_COST, rarityShards } from './crafting'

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

export function completionClawbacksForRemoval(data: AppData, rewardIds: string[]): WalletTransaction[] {
  return [...new Set(rewardIds)].flatMap((rewardId) => {
    const earned = data.cardGame.transactions.find(
      (transaction) => transaction.id === rewardId && transaction.reason === 'habit-completion',
    )
    const clawbackId = `clawback:${rewardId}`
    return earned && earned.amount > 0
      && !data.cardGame.transactions.some((transaction) => transaction.id === clawbackId)
      ? [{
          id: clawbackId,
          amount: -earned.amount,
          reason: 'completion-clawback' as const,
          createdAt: new Date().toISOString(),
        }]
      : []
  })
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
  openTenPack: (cards: CollectibleCard[], random?: () => number, bannerId?: string) => string[]
  claimBattlePassTier: (tier: number) => void
  claimDailyLoginReward: (date?: string) => void
  claimAchievement: (achievementId: string, catalog: CollectibleCard[]) => void
  dismantleCard: (cardId: string, catalog: CollectibleCard[]) => void
  craftCard: (cardId: string, catalog: CollectibleCard[]) => void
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

function awardBattlePassForCompletion(data: AppData, completionId: string, date: string): AppData {
  const seasonId = seasonIdForDate(todayKey(data.settings.homeTimezone))
  if (seasonIdForDate(date) !== seasonId) return data
  const pass = normalizeBattlePass(data.cardGame.battlePass, seasonId)
  if (pass.earnedCompletionIds.includes(completionId)) return data
  return {
    ...data,
    cardGame: {
      ...data.cardGame,
      battlePass: {
        ...pass,
        xp: pass.xp + BATTLE_PASS_COMPLETION_XP,
        earnedCompletionIds: [...pass.earnedCompletionIds, completionId],
      },
    },
  }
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
    const rewardIds = Object.entries(data.completions)
      .filter(([, ids]) => ids.includes(id))
      .map(([date]) => `completion:${id}:${date}`)
    const clawbacks = completionClawbacksForRemoval(data, rewardIds)
    commit(set, {
      ...data,
      habits: data.habits.filter((h) => h.id !== id),
      completions,
      cardGame: clawbacks.length
        ? { ...data.cardGame, transactions: [...data.cardGame.transactions, ...clawbacks] }
        : data.cardGame,
    })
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
    const rewardedHabit = data.habits.find((habit) => habit.id === habitId)
    const shouldReward =
      !removing &&
      rewardedHabit !== undefined &&
      !data.cardGame.transactions.some((transaction) => transaction.id === rewardId)
    let nextData: AppData = {
      ...data,
      completions,
      cardGame: shouldReward
        ? {
            ...data.cardGame,
            transactions: [
              ...data.cardGame.transactions,
              { id: rewardId, amount: completionReward(rewardedHabit!.difficulty), reason: 'habit-completion', createdAt: new Date().toISOString() },
            ],
          }
        : data.cardGame,
    }
    if (removing) {
      const clawbacks = completionClawbacksForRemoval(data, [rewardId])
      if (clawbacks.length > 0) {
        nextData = {
          ...nextData,
          cardGame: {
            ...nextData.cardGame,
            transactions: [...nextData.cardGame.transactions, ...clawbacks],
          },
        }
      }
    }
    if (!removing && data.habits.some((habit) => habit.id === habitId)) {
      nextData = awardBattlePassForCompletion(nextData, rewardId, date)
    }
    commit(set, nextData)
  },

  bulkComplete: (date, habitIds) => {
    const data = get().data
    const today = todayKey(data.settings.homeTimezone)
    if (date > today) return
    const setIds = new Set(data.completions[date] ?? [])
    const newlyAdded = [...new Set(habitIds)].filter((id) => !setIds.has(id))
    newlyAdded.forEach((id) => setIds.add(id))
    const knownHabits = new Map(data.habits.map((habit) => [habit.id, habit]))
    const existingTransactions = new Set(data.cardGame.transactions.map((transaction) => transaction.id))
    const rewards = newlyAdded
      .filter((id) => knownHabits.has(id) && !existingTransactions.has(`completion:${id}:${date}`))
      .map((id) => ({
        id: `completion:${id}:${date}`,
        amount: completionReward(knownHabits.get(id)!.difficulty),
        reason: 'habit-completion' as const,
        createdAt: new Date().toISOString(),
      }))
    let nextData: AppData = {
      ...data,
      completions: { ...data.completions, [date]: [...setIds] },
      cardGame: rewards.length
        ? { ...data.cardGame, transactions: [...data.cardGame.transactions, ...rewards] }
        : data.cardGame,
    }
    for (const id of newlyAdded) {
      if (knownHabits.has(id)) {
        nextData = awardBattlePassForCompletion(nextData, `completion:${id}:${date}`, date)
      }
    }
    commit(set, nextData)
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

  openTenPack: (cards, random = Math.random, bannerId = LOB_BANNER_ID) => {
    const data = get().data
    if (walletBalance(data.cardGame.transactions) < TEN_PACK_COST) {
      throw new Error(`You need ${TEN_PACK_COST} Duel Points to open a ten-pack bundle.`)
    }
    if (cards.length < PACK_SIZE) {
      throw new Error(`A pack needs at least ${PACK_SIZE} distinct cards.`)
    }
    if (!hasSuperRarePlus(cards)) {
      throw new Error('This banner has no Super Rare or better cards for the ten-pack guarantee.')
    }
    if (!hasSecretRare(cards)) {
      throw new Error('This banner has no Secret Rare card for its ten-pack pity sequence.')
    }

    const bundleId = uid()
    const openedAt = new Date().toISOString()
    let missedSecretRare = data.cardGame.pityByBanner[bannerId] ?? 0
    let foundSuperRarePlus = false
    const packOpenings = []

    for (let index = 0; index < TEN_PACK_COUNT; index++) {
      const guaranteeSecretRare = missedSecretRare >= SECRET_RARE_PITY_PACKS - 1
      const guaranteeSuperRare = !foundSuperRarePlus && index === TEN_PACK_COUNT - 1
      const drawn = drawPack(cards, random, guaranteeSecretRare, guaranteeSuperRare)
      foundSuperRarePlus ||= hasSuperRarePlus(drawn)
      missedSecretRare = hasSecretRare(drawn)
        ? 0
        : Math.min(missedSecretRare + 1, SECRET_RARE_PITY_PACKS - 1)
      packOpenings.push({
        id: uid(),
        bundleId,
        bannerId,
        cardIds: drawn.map((card) => card.id),
        openedAt,
        cost: PACK_COST,
      })
    }

    commit(set, {
      ...data,
      cardGame: {
        ...data.cardGame,
        transactions: [
          ...data.cardGame.transactions,
          {
            id: `bundle:${bundleId}`,
            amount: -TEN_PACK_COST,
            reason: 'pack-purchase',
            createdAt: openedAt,
          },
        ],
        openedPacks: [...data.cardGame.openedPacks, ...packOpenings],
        pityByBanner: { ...data.cardGame.pityByBanner, [bannerId]: missedSecretRare },
      },
    })
    return packOpenings.map((pack) => pack.id)
  },

  claimBattlePassTier: (tier) => {
    const data = get().data
    const today = todayKey(data.settings.homeTimezone)
    const seasonId = seasonIdForDate(today)
    const pass = normalizeBattlePass(data.cardGame.battlePass, seasonId)
    const tierData = battlePassTiers().find((entry) => entry.tier === tier)
    if (!tierData) throw new Error('That Battle Pass tier does not exist.')
    if (pass.xp < tierData.xpRequired) throw new Error('That Battle Pass tier is not reached yet.')
    if (pass.claimedTiers.includes(tier)) return

    const rewardId = `battle-pass:${seasonId}:${tier}`
    let cardGame = {
      ...data.cardGame,
      battlePass: {
        ...pass,
        claimedTiers: [...pass.claimedTiers, tier].sort((a, b) => a - b),
      },
    }
    if (tierData.reward.type === 'duel-points') {
      cardGame = {
        ...cardGame,
        transactions: [
          ...cardGame.transactions,
          {
            id: rewardId,
            amount: tierData.reward.amount,
            reason: 'battle-pass-reward',
            createdAt: new Date().toISOString(),
          },
        ],
      }
    } else {
      cardGame = {
        ...cardGame,
        seasonCardIds: [...new Set([...cardGame.seasonCardIds, SEASON_CARD_ID])],
      }
    }
    commit(set, { ...data, cardGame })
  },

  claimDailyLoginReward: (date) => {
    const data = get().data
    const today = todayKey(data.settings.homeTimezone)
    if (date !== undefined && date !== today) throw new Error('Daily login rewards can only be claimed for today.')
    const login = normalizeDailyLogin(data.cardGame.dailyLogin)
    const status = dailyLoginStatus(login, today)
    if (status.claimed) return
    const rewardId = `daily-login:${today}`
    if (data.cardGame.transactions.some((transaction) => transaction.id === rewardId)) return
    commit(set, {
      ...data,
      cardGame: {
        ...data.cardGame,
        transactions: [
          ...data.cardGame.transactions,
          {
            id: rewardId,
            amount: status.reward,
            reason: 'daily-login-reward',
            createdAt: new Date().toISOString(),
          },
        ],
        dailyLogin: {
          lastVisitDate: today,
          streak: status.nextStreak,
          bestStreak: Math.max(login.bestStreak, status.nextStreak),
          lastClaimDate: today,
        },
      },
    })
  },

  claimAchievement: (achievementId, catalog) => {
    const data = get().data
    const progress = achievementProgress(data, catalog).find((item) => item.achievement.id === achievementId)
    if (!progress) throw new Error('That achievement does not exist.')
    if (!progress.eligible) throw new Error('That achievement has not been reached yet.')
    if (progress.claimed) return
    const reward = achievementRewardTransaction(achievementId, progress.achievement.reward)
    commit(set, {
      ...data,
      cardGame: { ...data.cardGame, transactions: [...data.cardGame.transactions, reward] },
    })
  },

  dismantleCard: (cardId, catalog) => {
    const data = get().data
    const card = catalog.find((item) => item.id === cardId)
    if (!card) throw new Error('That card is not in the loaded catalog.')
    const counts = collectionCounts(
      data.cardGame.openedPacks,
      data.cardGame.starterCardIds,
      data.cardGame.seasonCardIds,
      data.cardGame.craftingTransactions ?? [],
    )
    if ((counts[cardId] ?? 0) <= 1) throw new Error('Keep at least one copy of each printing in your collection.')
    const rarity = rarityBand(card.rarity)
    const transaction = {
      id: uid(),
      kind: 'dismantle' as const,
      cardId,
      rarity,
      shardAmount: 1,
      createdAt: new Date().toISOString(),
    }
    commit(set, {
      ...data,
      cardGame: {
        ...data.cardGame,
        craftingTransactions: [...(data.cardGame.craftingTransactions ?? []), transaction],
      },
    })
  },

  craftCard: (cardId, catalog) => {
    const data = get().data
    const card = catalog.find((item) => item.id === cardId)
    if (!card) throw new Error('That card is not in the loaded catalog.')
    const rarity = rarityBand(card.rarity)
    const cost = CRAFTING_COST[rarity]
    const balances = rarityShards(data.cardGame.craftingTransactions ?? [])
    if (balances[rarity] < cost) throw new Error(`You need ${cost} ${rarity} shards to craft this card.`)
    const transaction = {
      id: uid(),
      kind: 'craft' as const,
      cardId,
      rarity,
      shardAmount: cost,
      createdAt: new Date().toISOString(),
    }
    commit(set, {
      ...data,
      cardGame: {
        ...data.cardGame,
        craftingTransactions: [...(data.cardGame.craftingTransactions ?? []), transaction],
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
