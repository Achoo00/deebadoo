import { afterEach, describe, expect, it } from 'vitest'
import {
  cacheCatalog,
  CARD_CATALOG_CACHE_KEY,
  collectionCounts,
  DEMO_BANNER_ID,
  DEMO_CARDS,
  drawPack,
  hasSecretRare,
  LOB_SET_NAME,
  PACK_COST,
  PACK_SIZE,
  parseLobCatalog,
  readCachedCatalog,
  SECRET_RARE_PITY_PACKS,
  walletBalance,
} from './cards'
import { useStore } from './store'
import { defaultData } from './storage'
import { todayKey } from './dates'
import type { Habit } from './types'

const fakeStorage = () => {
  const values = new Map<string, string>()
  return {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => { values.set(key, value) },
  }
}

describe('card catalog and pack logic', () => {
  it('parses only LOB printings and keeps edition unknown when the API omits it', () => {
    const cards = parseLobCatalog({
      data: [{
        id: 123,
        name: 'Example',
        type: 'Normal Monster',
        desc: 'A sample effect description used to test card details.',
        atk: 1200,
        def: 2000,
        level: 4,
        attribute: 'WATER',
        race: 'Spellcaster',
        card_images: [{
          id: 123,
          image_url: 'https://images.ygoprodeck.com/images/cards/123.jpg',
          image_url_small: 'https://images.ygoprodeck.com/images/cards_small/123.jpg',
          image_url_cropped: 'https://images.ygoprodeck.com/images/cards_cropped/123.jpg',
        }],
        card_sets: [
          { set_name: LOB_SET_NAME, set_code: 'LOB-001', set_rarity: 'Ultra Rare' },
          { set_name: 'Metal Raiders', set_code: 'MRD-001', set_rarity: 'Ultra Rare' },
        ],
      }],
    })
    expect(cards).toHaveLength(1)
    expect(cards[0]).toMatchObject({
      setCode: 'LOB-001',
      edition: 'unknown',
      source: 'ygoprodeck',
      imageUrl: 'https://images.ygoprodeck.com/images/cards/123.jpg',
      artworkUrl: 'https://images.ygoprodeck.com/images/cards_cropped/123.jpg',
      description: 'A sample effect description used to test card details.',
      atk: 1200,
      def: 2000,
      level: 4,
      attribute: 'WATER',
      race: 'Spellcaster',
    })
  })

  it('accepts LOB short-print rarity variants', () => {
    const cards = parseLobCatalog({
      data: [{
        id: 123,
        name: 'Example',
        card_sets: [
          { set_name: LOB_SET_NAME, set_code: 'LOB-001', set_rarity: 'Short Print' },
          { set_name: LOB_SET_NAME, set_code: 'LOB-002', set_rarity: 'Super Short Print' },
        ],
      }],
    })
    expect(cards.map((card) => card.rarity)).toEqual(['Short Print', 'Super Short Print'])
    expect(drawPack([...cards, ...DEMO_CARDS.slice(0, 3)], () => 0)).toHaveLength(PACK_SIZE)
  })

  it('rejects source responses with no usable LOB entries', () => {
    expect(() => parseLobCatalog({ data: [] })).toThrow(/no "Legend of Blue Eyes White Dragon" printings/)
  })

  it('caches the catalog and rejects corrupt cached JSON explicitly', () => {
    const storage = fakeStorage()
    cacheCatalog(DEMO_CARDS, storage)
    expect(readCachedCatalog(storage)).toEqual(DEMO_CARDS)
    storage.setItem(CARD_CATALOG_CACHE_KEY, '{')
    expect(() => readCachedCatalog(storage)).toThrow(/unreadable/)
  })

  it('draws a five-card pack without duplicate printings', () => {
    const pack = drawPack(DEMO_CARDS, () => 0)
    expect(pack).toHaveLength(PACK_SIZE)
    expect(new Set(pack.map((card) => card.id)).size).toBe(PACK_SIZE)
  })

  it('reserves a distinct Secret Rare as the final card when the guarantee is due', () => {
    const pack = drawPack(DEMO_CARDS, () => 0, true)
    expect(pack).toHaveLength(PACK_SIZE)
    expect(new Set(pack.map((card) => card.id)).size).toBe(PACK_SIZE)
    expect(pack.at(-1)?.rarity).toBe('Secret Rare')
  })

  it('requires enough distinct cards to make a pack', () => {
    expect(() => drawPack(DEMO_CARDS.slice(0, PACK_SIZE - 1))).toThrow(/at least 5 distinct cards/)
  })

  it('derives wallet and collection counts from durable transactions and pack history', () => {
    expect(walletBalance([{ amount: 125 }, { amount: -PACK_COST }])).toBe(25)
    expect(collectionCounts([{ cardIds: ['a', 'a', 'b'] }])).toEqual({ a: 2, b: 1 })
    expect(collectionCounts([{ cardIds: ['a'] }], ['a', 'b'])).toEqual({ a: 2, b: 1 })
  })
})

describe('store card rewards and pack purchase', () => {
  const habit: Habit = {
    id: 'habit-1',
    name: 'Walk',
    categoryIds: [],
    primaryCategoryId: null,
    tagIds: [],
    difficulty: 1,
    frequency: { period: 'day', target: 1 },
    createdAt: new Date().toISOString(),
    archived: false,
    inactiveRanges: [],
  }

  afterEach(() => {
    useStore.setState({ data: defaultData(), saveError: false })
  })

  it('awards a completion once even if it is removed and re-added', () => {
    const data = { ...defaultData(), habits: [habit], settings: { ...defaultData().settings, homeTimezone: 'UTC' } }
    useStore.setState({ data })
    const date = todayKey('UTC')
    useStore.getState().toggleCompletion(habit.id, date)
    useStore.getState().toggleCompletion(habit.id, date)
    useStore.getState().toggleCompletion(habit.id, date)
    expect(walletBalance(useStore.getState().data.cardGame.transactions)).toBe(25)
  })

  it('does not award currency for a completion imported into the store', () => {
    const date = todayKey('UTC')
    useStore.setState({
      data: {
        ...defaultData(),
        habits: [habit],
        completions: { [date]: [habit.id] },
        settings: { ...defaultData().settings, homeTimezone: 'UTC' },
      },
    })
    expect(walletBalance(useStore.getState().data.cardGame.transactions)).toBe(0)
  })

  it('charges once and records all pulls, while refusing an unaffordable pack', () => {
    const data = {
      ...defaultData(),
      cardGame: {
        transactions: [{ id: 'seed', amount: PACK_COST, reason: 'habit-completion' as const, createdAt: new Date().toISOString() }],
        openedPacks: [],
        pityByBanner: {},
        starterCardIds: [],
      },
    }
    useStore.setState({ data })
    useStore.getState().openPack(DEMO_CARDS, () => 0, DEMO_BANNER_ID)
    const after = useStore.getState().data.cardGame
    expect(after.openedPacks[0].cardIds).toHaveLength(PACK_SIZE)
    expect(walletBalance(after.transactions)).toBe(0)
    expect(() => useStore.getState().openPack(DEMO_CARDS)).toThrow(/need 100 Duel Points/)
    expect(useStore.getState().data.cardGame.openedPacks).toHaveLength(1)
  })

  it('guarantees a Secret Rare on pack ten after nine misses and resets the counter', () => {
    const data = {
      ...defaultData(),
      cardGame: {
        transactions: [{ id: 'seed', amount: PACK_COST * SECRET_RARE_PITY_PACKS, reason: 'habit-completion' as const, createdAt: new Date().toISOString() }],
        openedPacks: [],
        pityByBanner: {},
        starterCardIds: [],
      },
    }
    useStore.setState({ data })
    for (let packNumber = 1; packNumber <= SECRET_RARE_PITY_PACKS; packNumber++) {
      useStore.getState().openPack(DEMO_CARDS, () => 0, DEMO_BANNER_ID)
      const state = useStore.getState().data.cardGame
      if (packNumber < SECRET_RARE_PITY_PACKS) {
        expect(hasSecretRare(DEMO_CARDS.filter((card) => state.openedPacks.at(-1)?.cardIds.includes(card.id)))).toBe(false)
        expect(state.pityByBanner[DEMO_BANNER_ID]).toBe(packNumber)
      }
    }
    const finalState = useStore.getState().data.cardGame
    const finalPack = finalState.openedPacks.at(-1)
    expect(finalPack?.cardIds.some((id) => DEMO_CARDS.find((card) => card.id === id)?.rarity === 'Secret Rare')).toBe(true)
    expect(finalState.pityByBanner[DEMO_BANNER_ID]).toBe(0)
  })

  it('does not charge a due guarantee when the active catalog has no Secret Rare', () => {
    const data = {
      ...defaultData(),
      cardGame: {
        transactions: [{ id: 'seed', amount: PACK_COST, reason: 'habit-completion' as const, createdAt: new Date().toISOString() }],
        openedPacks: [],
        pityByBanner: { [DEMO_BANNER_ID]: SECRET_RARE_PITY_PACKS - 1 },
        starterCardIds: [],
      },
    }
    useStore.setState({ data })
    const cardsWithoutSecret = DEMO_CARDS.filter((card) => card.rarity !== 'Secret Rare')
    expect(() => useStore.getState().openPack(cardsWithoutSecret, () => 0, DEMO_BANNER_ID)).toThrow(/no Secret Rare cards available/)
    expect(useStore.getState().data.cardGame.transactions).toHaveLength(1)
    expect(useStore.getState().data.cardGame.openedPacks).toHaveLength(0)
  })
})
