import { afterEach, describe, expect, it } from 'vitest'
import {
  cacheCatalog,
  CARD_CATALOG_CACHE_KEY,
  chooseRarity,
  completionReward,
  rarityOdds,
  collectionCounts,
  DEMO_BANNER_ID,
  DEMO_CARDS,
  drawPack,
  hasSecretRare,
  hasSuperRarePlus,
  LOB_SET_NAME,
  PACK_COST,
  PACK_SIZE,
  RARITY_WEIGHTS,
  parseLobCatalog,
  readCachedCatalog,
  SECRET_RARE_PITY_PACKS,
  TEN_PACK_COST,
  TEN_PACK_COUNT,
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

  it('uses the disclosed rarity weights at each deterministic boundary', () => {
    const available = new Set(RARITY_WEIGHTS.map(({ rarity }) => rarity))
    expect([0, .6, .85, .95, .99].map((roll) => chooseRarity(available, () => roll))).toEqual([
      'Common', 'Rare', 'Super Rare', 'Ultra Rare', 'Secret Rare',
    ])
  })

  it('can guarantee a Super Rare or better in a pack', () => {
    const pack = drawPack(DEMO_CARDS, () => .99, false, true)
    expect(hasSuperRarePlus(pack)).toBe(true)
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

  it('scales completion Duel Points by difficulty (10-50)', () => {
    expect([1, 2, 3, 4, 5].map(completionReward)).toEqual([10, 20, 30, 40, 50])
    expect(completionReward(0)).toBe(10)
    expect(completionReward(9)).toBe(50)
  })

  it('awards difficulty-scaled DP and claws back the stored amount', () => {
    const hard: Habit = {
      id: 'habit-hard', name: 'Hard', categoryIds: [], primaryCategoryId: null, tagIds: [],
      difficulty: 4, frequency: { period: 'day', target: 1 },
      createdAt: new Date().toISOString(), archived: false, inactiveRanges: [],
    }
    const data = { ...defaultData(), habits: [hard], settings: { ...defaultData().settings, homeTimezone: 'UTC' } }
    useStore.setState({ data })
    const date = todayKey('UTC')
    useStore.getState().toggleCompletion(hard.id, date)
    expect(walletBalance(useStore.getState().data.cardGame.transactions)).toBe(40)
    useStore.getState().toggleCompletion(hard.id, date)
    expect(walletBalance(useStore.getState().data.cardGame.transactions)).toBe(0)
  })

  it('displayed rarity odds equal true roll odds regardless of printing counts', () => {
    // Skewed catalog: many Common printings, one of each other rarity.
    const skewed = [
      ...Array.from({ length: 200 }, (_, i) => ({ ...DEMO_CARDS[0], id: `c-${i}` })),
      ...DEMO_CARDS.filter((c) => c.rarity !== 'Common').slice(0, 8),
    ]
    const odds = rarityOdds(skewed)
    expect(odds.map((o) => o.rarity)).toEqual(['Common', 'Rare', 'Super Rare', 'Ultra Rare', 'Secret Rare'])
    expect(odds.map((o) => o.percent)).toEqual([60, 25, 10, 4, 1])
    expect(odds.reduce((sum, o) => sum + o.percent, 0)).toBeCloseTo(100)
    // Missing rarities renormalize over those present.
    const noSecret = rarityOdds(DEMO_CARDS.filter((c) => c.rarity !== 'Secret Rare'))
    expect(noSecret.find((o) => o.rarity === 'Common')?.percent).toBeCloseTo(60 / 99 * 100)
  })

  it('derives wallet and collection counts from durable transactions and pack history', () => {
    expect(walletBalance([{ amount: 125 }, { amount: -PACK_COST }])).toBe(25)
    expect(collectionCounts([{ cardIds: ['a', 'a', 'b'] }])).toEqual({ a: 2, b: 1 })
    expect(collectionCounts([{ cardIds: ['a'] }], ['a', 'b'])).toEqual({ a: 2, b: 1 })
    expect(collectionCounts([{ cardIds: ['a', 'a'] }], [], [], [
      { kind: 'dismantle', cardId: 'a' },
      { kind: 'craft', cardId: 'b' },
    ])).toEqual({ a: 1, b: 1 })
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
    const transactions = useStore.getState().data.cardGame.transactions
    expect(walletBalance(transactions)).toBe(0)
    expect(transactions.filter((transaction) => transaction.reason === 'completion-clawback')).toHaveLength(1)
  })

  it('claws back the original reward once, even when the wallet is already spent', () => {
    const data = {
      ...defaultData(),
      habits: [habit],
      completions: { [todayKey('UTC')]: [habit.id] },
      settings: { ...defaultData().settings, homeTimezone: 'UTC' },
      cardGame: {
        ...defaultData().cardGame,
        transactions: [
          { id: `completion:${habit.id}:${todayKey('UTC')}`, amount: 25, reason: 'habit-completion' as const, createdAt: new Date().toISOString() },
          { id: 'spent', amount: -100, reason: 'pack-purchase' as const, createdAt: new Date().toISOString() },
        ],
      },
    }
    useStore.setState({ data })
    useStore.getState().toggleCompletion(habit.id, todayKey('UTC'))
    useStore.getState().toggleCompletion(habit.id, todayKey('UTC'))
    useStore.getState().toggleCompletion(habit.id, todayKey('UTC'))
    const transactions = useStore.getState().data.cardGame.transactions
    expect(walletBalance(transactions)).toBe(-100)
    expect(transactions.filter((transaction) => transaction.reason === 'completion-clawback')).toHaveLength(1)
  })

  it('claws back active rewards when permanently deleting a habit', () => {
    const date = todayKey('UTC')
    const data = {
      ...defaultData(),
      habits: [habit],
      completions: { [date]: [habit.id] },
      settings: { ...defaultData().settings, homeTimezone: 'UTC' },
      cardGame: {
        ...defaultData().cardGame,
        transactions: [{
          id: `completion:${habit.id}:${date}`,
          amount: 25,
          reason: 'habit-completion' as const,
          createdAt: new Date().toISOString(),
        }],
      },
    }
    useStore.setState({ data })
    useStore.getState().deleteHabit(habit.id)
    const after = useStore.getState().data
    expect(after.completions).toEqual({})
    expect(walletBalance(after.cardGame.transactions)).toBe(0)
    expect(after.cardGame.transactions.filter((transaction) => transaction.reason === 'completion-clawback')).toHaveLength(1)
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
        ...defaultData().cardGame,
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

  it('opens ten packs for one 900-DP debit with 50 pulls and an SR+ guarantee', () => {
    const data = {
      ...defaultData(),
      cardGame: {
        ...defaultData().cardGame,
        transactions: [{ id: 'seed', amount: TEN_PACK_COST, reason: 'habit-completion' as const, createdAt: new Date().toISOString() }],
      },
    }
    useStore.setState({ data })
    const packIds = useStore.getState().openTenPack(DEMO_CARDS, () => 0, DEMO_BANNER_ID)
    const cardGame = useStore.getState().data.cardGame
    const opened = cardGame.openedPacks.filter((pack) => packIds.includes(pack.id))
    const pulledCards = opened.flatMap((pack) => DEMO_CARDS.filter((card) => pack.cardIds.includes(card.id)))
    expect(opened).toHaveLength(TEN_PACK_COUNT)
    expect(opened.every((pack) => pack.cardIds.length === PACK_SIZE)).toBe(true)
    expect(new Set(opened.map((pack) => pack.bundleId)).size).toBe(1)
    expect(pulledCards).toHaveLength(50)
    expect(hasSuperRarePlus(pulledCards)).toBe(true)
    expect(walletBalance(cardGame.transactions)).toBe(0)
    expect(cardGame.transactions.filter((transaction) => transaction.id.startsWith('bundle:'))).toHaveLength(1)
    expect(cardGame.transactions.find((transaction) => transaction.id.startsWith('bundle:'))?.amount).toBe(-TEN_PACK_COST)
    expect(cardGame.pityByBanner[DEMO_BANNER_ID]).toBe(0)
  })

  it('does not partially charge a ten-pack bundle when its guarantee cannot be met', () => {
    const data = {
      ...defaultData(),
      cardGame: {
        ...defaultData().cardGame,
        transactions: [{ id: 'seed', amount: TEN_PACK_COST, reason: 'habit-completion' as const, createdAt: new Date().toISOString() }],
      },
    }
    useStore.setState({ data })
    const cardsWithoutSecret = DEMO_CARDS.filter((card) => card.rarity !== 'Secret Rare')
    expect(() => useStore.getState().openTenPack(cardsWithoutSecret, () => 0, DEMO_BANNER_ID)).toThrow(/no Secret Rare/)
    expect(useStore.getState().data.cardGame.openedPacks).toHaveLength(0)
    expect(walletBalance(useStore.getState().data.cardGame.transactions)).toBe(TEN_PACK_COST)
  })

  it('guarantees a Secret Rare on pack ten after nine misses and resets the counter', () => {
    const data = {
      ...defaultData(),
      cardGame: {
        ...defaultData().cardGame,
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
        ...defaultData().cardGame,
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
