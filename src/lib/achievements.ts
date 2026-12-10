import type { AppData, WalletTransaction } from './types'
import { collectionCounts, rarityBand, type CollectibleCard } from './cards'
import { SAMPLE_CARDS } from './sampleCards'
import { SEASON_CARD } from './battlePass'

export interface AchievementDefinition {
  id: string
  title: string
  description: string
  target: number
  reward: number
  kind: 'check-ins' | 'login-streak' | 'distinct-cards' | 'sr-plus'
}

export const ACHIEVEMENTS: AchievementDefinition[] = [
  { id: 'checkins-10', title: 'Getting Started', description: 'Record 10 habit check-ins.', target: 10, reward: 50, kind: 'check-ins' },
  { id: 'checkins-25', title: 'Building Rhythm', description: 'Record 25 habit check-ins.', target: 25, reward: 100, kind: 'check-ins' },
  { id: 'checkins-100', title: 'A Hundred Strong', description: 'Record 100 habit check-ins.', target: 100, reward: 250, kind: 'check-ins' },
  { id: 'login-7', title: 'One Week In', description: 'Claim daily login rewards on 7 consecutive days.', target: 7, reward: 150, kind: 'login-streak' },
  { id: 'collection-10', title: 'Growing Binder', description: 'Own 10 distinct printings.', target: 10, reward: 100, kind: 'distinct-cards' },
  { id: 'collection-30', title: 'Thirty Deep', description: 'Own 30 distinct printings.', target: 30, reward: 300, kind: 'distinct-cards' },
  { id: 'first-sr-plus', title: 'Shining Pull', description: 'Own your first Super Rare or higher printing.', target: 1, reward: 100, kind: 'sr-plus' },
]

export interface AchievementProgress {
  achievement: AchievementDefinition
  progress: number
  claimed: boolean
  eligible: boolean
}

export function achievementProgress(data: AppData, catalog: CollectibleCard[]): AchievementProgress[] {
  const counts = collectionCounts(
    data.cardGame.openedPacks,
    data.cardGame.starterCardIds,
    data.cardGame.seasonCardIds,
    data.cardGame.craftingTransactions ?? [],
  )
  const distinctCards = Object.values(counts).filter((count) => count > 0).length
  const knownCards = new Map([...SAMPLE_CARDS, SEASON_CARD, ...catalog].map((card) => [card.id, card]))
  const ownsSrPlus = Object.entries(counts).some(([id, count]) => {
    const card = knownCards.get(id)
    if (count <= 0 || !card) return false
    try {
      return ['Super Rare', 'Ultra Rare', 'Secret Rare'].includes(rarityBand(card.rarity))
    } catch {
      return false
    }
  })
  const checkIns = Object.values(data.completions).reduce((sum, ids) => sum + ids.length, 0)
  const values: Record<AchievementDefinition['kind'], number> = {
    'check-ins': checkIns,
    'login-streak': data.cardGame.dailyLogin.bestStreak ?? data.cardGame.dailyLogin.streak,
    'distinct-cards': distinctCards,
    'sr-plus': ownsSrPlus ? 1 : 0,
  }
  const claimedIds = new Set(data.cardGame.transactions
    .filter((transaction) => transaction.reason === 'achievement-reward')
    .map((transaction) => transaction.id.replace(/^achievement:/, '')))
  return ACHIEVEMENTS.map((achievement) => ({
    achievement,
    progress: Math.min(values[achievement.kind], achievement.target),
    claimed: claimedIds.has(achievement.id),
    eligible: values[achievement.kind] >= achievement.target,
  }))
}

export function achievementRewardTransaction(
  achievementId: string,
  amount: number,
  createdAt = new Date().toISOString(),
): WalletTransaction {
  return {
    id: `achievement:${achievementId}`,
    amount,
    reason: 'achievement-reward',
    createdAt,
  }
}
