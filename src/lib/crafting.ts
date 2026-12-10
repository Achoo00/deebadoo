import type { CraftingTransaction } from './types'
import type { RarityBand } from './cards'

export const RARITY_BANDS: RarityBand[] = [
  'Common',
  'Rare',
  'Super Rare',
  'Ultra Rare',
  'Secret Rare',
]

export const CRAFTING_COST: Record<RarityBand, number> = {
  Common: 5,
  Rare: 10,
  'Super Rare': 20,
  'Ultra Rare': 40,
  'Secret Rare': 80,
}

export function rarityShards(transactions: CraftingTransaction[]): Record<RarityBand, number> {
  const balances = Object.fromEntries(RARITY_BANDS.map((rarity) => [rarity, 0])) as Record<RarityBand, number>
  for (const transaction of transactions) {
    if (!RARITY_BANDS.includes(transaction.rarity) || !Number.isInteger(transaction.shardAmount) || transaction.shardAmount <= 0) continue
    balances[transaction.rarity] += transaction.kind === 'dismantle'
      ? transaction.shardAmount
      : -transaction.shardAmount
  }
  return balances
}
