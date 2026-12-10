import { afterEach, describe, expect, it } from 'vitest'
import { collectionCounts, DEMO_CARDS } from './cards'
import { CRAFTING_COST, rarityShards } from './crafting'
import { defaultData } from './storage'
import { useStore } from './store'

describe('rarity shard crafting', () => {
  afterEach(() => useStore.setState({ data: defaultData(), saveError: false }))

  it('uses the fixed rarity recipe costs and derives balances from the transaction log', () => {
    expect(CRAFTING_COST).toEqual({
      Common: 5,
      Rare: 10,
      'Super Rare': 20,
      'Ultra Rare': 40,
      'Secret Rare': 80,
    })
    expect(rarityShards([
      { id: 'd1', kind: 'dismantle', cardId: 'a', rarity: 'Common', shardAmount: 6, createdAt: '' },
      { id: 'c1', kind: 'craft', cardId: 'b', rarity: 'Common', shardAmount: 5, createdAt: '' },
    ])).toMatchObject({ Common: 1 })
  })

  it('dismantles only an extra copy and crafts from the currently available catalog', () => {
    const data = defaultData()
    data.cardGame.openedPacks = [{
      id: 'p1', bannerId: 'demo-starter', cardIds: ['demo-001', 'demo-001', 'demo-002', 'demo-003', 'demo-004'],
      openedAt: new Date().toISOString(), cost: 100,
    }]
    data.cardGame.craftingTransactions = [1, 2, 3, 4].map((index) => ({
      id: `d${index}`, kind: 'dismantle' as const, cardId: `other-${index}`,
      rarity: 'Common' as const, shardAmount: 1, createdAt: '',
    }))
    useStore.setState({ data })
    const store = useStore.getState()
    store.dismantleCard('demo-001', DEMO_CARDS)
    expect(collectionCounts(
      useStore.getState().data.cardGame.openedPacks,
      [],
      [],
      useStore.getState().data.cardGame.craftingTransactions,
    )['demo-001']).toBe(1)
    expect(rarityShards(useStore.getState().data.cardGame.craftingTransactions).Common).toBe(5)

    useStore.getState().craftCard('demo-002', DEMO_CARDS)
    const final = useStore.getState().data.cardGame
    expect(rarityShards(final.craftingTransactions).Common).toBe(0)
    expect(collectionCounts(final.openedPacks, [], [], final.craftingTransactions)['demo-002']).toBe(2)
    expect(final.craftingTransactions.at(-1)).toMatchObject({ kind: 'craft', cardId: 'demo-002', shardAmount: 5 })
  })

  it('rejects dismantling a last copy, unavailable cards, and insufficient shards', () => {
    const data = defaultData()
    data.cardGame.openedPacks = [{ id: 'p1', bannerId: 'demo-starter', cardIds: ['demo-001'], openedAt: '', cost: 100 }]
    useStore.setState({ data })
    const store = useStore.getState()
    expect(() => store.dismantleCard('demo-001', DEMO_CARDS)).toThrow(/at least one copy/)
    expect(() => store.dismantleCard('missing', DEMO_CARDS)).toThrow(/loaded catalog/)
    expect(() => store.craftCard('demo-001', DEMO_CARDS)).toThrow(/need 5 Common shards/)
  })
})
