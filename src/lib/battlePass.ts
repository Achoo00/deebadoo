import type { BattlePassData, CardGameData } from './types'
import type { CollectibleCard } from './cards'
import { diffDays, endOfMonth } from './dates'

export const BATTLE_PASS_COMPLETION_XP = 10
export const BATTLE_PASS_TIER_COUNT = 30

export type BattlePassReward =
  | { type: 'duel-points'; amount: number }
  | { type: 'season-card'; cardId: string }

export interface BattlePassTier {
  tier: number
  xpRequired: number
  reward: BattlePassReward
}

export const SEASON_CARD_ID = '89631139:LOB-001:Ultra Rare'

export const SEASON_CARD: CollectibleCard = {
  id: SEASON_CARD_ID,
  name: 'Blue-Eyes White Dragon',
  setName: 'Legend of Blue Eyes White Dragon',
  setCode: 'LOB-001',
  rarity: 'Ultra Rare',
  type: 'Dragon / Normal',
  source: 'ygoprodeck',
  sourceUrl: 'https://www.yugioh-card.com/',
  imageUrl: 'https://images.ygoprodeck.com/images/cards/89631139.jpg',
  artworkUrl: 'https://images.ygoprodeck.com/images/cards_cropped/89631139.jpg',
  description: 'The season reward for completing the Battle Pass.',
  atk: 3000,
  def: 2500,
  level: 8,
  attribute: 'LIGHT',
  race: 'Dragon',
  edition: 'unknown',
}

export function seasonIdForDate(dateKey: string): string {
  return dateKey.slice(0, 7)
}

export function battlePassName(seasonId: string): string {
  const [year, month] = seasonId.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, 1, 12))
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' })
}

export function tierReward(tier: number): BattlePassReward {
  if (tier === BATTLE_PASS_TIER_COUNT) return { type: 'season-card', cardId: SEASON_CARD_ID }
  if (tier % 5 === 0) return { type: 'duel-points', amount: 100 }
  if (tier % 3 === 0) return { type: 'duel-points', amount: 50 }
  return { type: 'duel-points', amount: 25 }
}

export function battlePassTiers(): BattlePassTier[] {
  return Array.from({ length: BATTLE_PASS_TIER_COUNT }, (_, index) => {
    const tier = index + 1
    return { tier, xpRequired: tier * 50, reward: tierReward(tier) }
  })
}

export function normalizeBattlePass(
  value: BattlePassData | undefined,
  seasonId: string,
): BattlePassData {
  if (!value || value.seasonId !== seasonId) {
    return { seasonId, xp: 0, claimedTiers: [], earnedCompletionIds: [] }
  }
  const claimedTiers = Array.isArray(value.claimedTiers) ? value.claimedTiers : []
  const earnedCompletionIds = Array.isArray(value.earnedCompletionIds) ? value.earnedCompletionIds : []
  return {
    seasonId,
    xp: Number.isInteger(value.xp) && value.xp >= 0 ? value.xp : 0,
    claimedTiers: [...new Set(claimedTiers.filter((tier) =>
      Number.isInteger(tier) && tier >= 1 && tier <= BATTLE_PASS_TIER_COUNT,
    ))].sort((a, b) => a - b),
    earnedCompletionIds: [...new Set(earnedCompletionIds.filter((id): id is string => typeof id === 'string' && id.length > 0))],
  }
}

export function currentBattlePass(cardGame: CardGameData, dateKey: string): BattlePassData {
  return normalizeBattlePass(cardGame.battlePass, seasonIdForDate(dateKey))
}

export function reachedTier(pass: BattlePassData): number {
  let reached = 0
  for (const tier of battlePassTiers()) {
    if (pass.xp >= tier.xpRequired) reached = tier.tier
  }
  return reached
}

export function nextBattlePassTier(pass: BattlePassData): BattlePassTier | undefined {
  return battlePassTiers().find((tier) => pass.xp < tier.xpRequired)
}

export function seasonDaysRemaining(dateKey: string): number {
  return diffDays(endOfMonth(dateKey), dateKey)
}

export function rewardLabel(reward: BattlePassReward): string {
  return reward.type === 'season-card'
    ? 'Blue-Eyes White Dragon'
    : `${reward.amount} Duel Points`
}
