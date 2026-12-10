import type { CollectibleCard } from './cards'
import { rarityBand } from './cards'

export const FINITE_COLLECTION_SIZE = 30

export interface FiniteCollectionEntry {
  card: CollectibleCard
  ownedCopies: number
  owned: boolean
  rarityBand: 'Common' | 'Rare' | 'Super Rare' | 'Ultra Rare' | 'Secret Rare'
}

export interface FiniteCollection {
  entries: FiniteCollectionEntry[]
  ownedCount: number
  completionPercent: number
  complete: boolean
  rarityCounts: Record<string, { owned: number; total: number }>
}

export function finiteCollectionCards(cards: CollectibleCard[]): CollectibleCard[] {
  const unique = new Map<string, CollectibleCard>()
  for (const card of cards) {
    if (card.source !== 'ygoprodeck' || !card.id || !card.name || !card.setCode) continue
    try {
      rarityBand(card.rarity)
    } catch {
      continue
    }
    if (!unique.has(card.id)) unique.set(card.id, card)
  }
  return [...unique.values()]
    .sort((a, b) =>
      a.setCode.localeCompare(b.setCode, undefined, { numeric: true }) ||
      a.name.localeCompare(b.name),
    )
    .slice(0, FINITE_COLLECTION_SIZE)
}

export function buildFiniteCollection(
  cards: CollectibleCard[],
  ownership: Record<string, number>,
): FiniteCollection {
  const entries = finiteCollectionCards(cards).map((card) => {
    const ownedCopies = ownership[card.id] ?? 0
    return {
      card,
      ownedCopies,
      owned: ownedCopies > 0,
      rarityBand: rarityBand(card.rarity),
    }
  })
  const ownedCount = entries.filter((entry) => entry.owned).length
  const rarityCounts: Record<string, { owned: number; total: number }> = {}
  for (const entry of entries) {
    const current = rarityCounts[entry.rarityBand] ?? { owned: 0, total: 0 }
    current.total++
    if (entry.owned) current.owned++
    rarityCounts[entry.rarityBand] = current
  }
  return {
    entries,
    ownedCount,
    completionPercent: entries.length
      ? Math.round(ownedCount / entries.length * 100)
      : 0,
    complete: entries.length === FINITE_COLLECTION_SIZE && ownedCount === FINITE_COLLECTION_SIZE,
    rarityCounts,
  }
}
