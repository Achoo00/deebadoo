import { describe, expect, it } from 'vitest'
import type { CollectibleCard } from './cards'
import { buildFiniteCollection, finiteCollectionCards, FINITE_COLLECTION_SIZE } from './finiteCollection'

const cards: CollectibleCard[] = Array.from({ length: 35 }, (_, index) => ({
  id: `lob:${index + 1}`,
  name: `Card ${String(index + 1).padStart(2, '0')}`,
  setName: 'Legend of Blue Eyes White Dragon',
  setCode: `LOB-${String(index + 1).padStart(3, '0')}`,
  rarity: index % 5 === 0 ? 'Ultra Rare' : 'Common',
  type: 'Normal Monster',
  source: 'ygoprodeck',
  edition: 'unknown',
}))

describe('Finite 30-card collection', () => {
  it('selects exactly 30 stable real-catalog printings', () => {
    const selected = finiteCollectionCards(cards)
    expect(selected).toHaveLength(FINITE_COLLECTION_SIZE)
    expect(selected[0].setCode).toBe('LOB-001')
  })

  it('counts distinct owned printings and not duplicates', () => {
    const result = buildFiniteCollection(cards, {
      'lob:1': 4,
      'lob:2': 1,
    })
    expect(result.ownedCount).toBe(2)
    expect(result.completionPercent).toBe(7)
  })

  it('includes rarity totals and handles an incomplete catalog', () => {
    const result = buildFiniteCollection(cards.slice(0, 10), {})
    expect(result.entries).toHaveLength(10)
    expect(result.complete).toBe(false)
    expect(result.rarityCounts.Common.total).toBeGreaterThan(0)
  })
})
