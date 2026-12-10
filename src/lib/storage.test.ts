import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadData, STORAGE_KEY } from './storage'
import { LOB_BANNER_ID } from './cards'
import { SAMPLE_CARD_IDS } from './sampleCards'

function memoryStorage() {
  const entries = new Map<string, string>()
  return {
    get length() { return entries.size },
    getItem: (key: string) => entries.get(key) ?? null,
    setItem: (key: string, value: string) => { entries.set(key, value) },
    removeItem: (key: string) => { entries.delete(key) },
    key: (index: number) => [...entries.keys()][index] ?? null,
  }
}

describe('storage schema migration', () => {
  afterEach(() => vi.unstubAllGlobals())

  it('migrates schema v2 data and preserves user records', () => {
    const storage = memoryStorage()
    storage.setItem('habit-tracker:v2:data', JSON.stringify({
      schemaVersion: 2,
      habits: [{ id: 'existing', name: 'Walk' }],
      completions: { '2026-11-30': ['existing'] },
      categories: [{ id: 'cat', name: 'Health', color: '#fff', icon: '+' }],
      tags: [],
      settings: { homeTimezone: 'UTC', onboardingCompleted: true, reduceMotion: false },
    }))
    vi.stubGlobal('localStorage', storage)

    const migrated = loadData()

    expect(migrated.schemaVersion).toBe(3)
    expect(migrated.habits[0].id).toBe('existing')
    expect(migrated.completions['2026-11-30']).toEqual(['existing'])
    expect(migrated.cardGame).toMatchObject({
      transactions: [],
      openedPacks: [],
      pityByBanner: {},
      starterCardIds: [],
      seasonCardIds: [],
    })
    expect(migrated.cardGame.battlePass.seasonId).toMatch(/^\d{4}-\d{2}$/)
    expect(migrated.cardGame.craftingTransactions).toEqual([])
    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null').schemaVersion).toBe(3)
  })

  it('adds banner pity defaults to existing v3 card data without dropping pack history', () => {
    const storage = memoryStorage()
    storage.setItem(STORAGE_KEY, JSON.stringify({
      schemaVersion: 3,
      habits: [],
      completions: {},
      categories: [{ id: 'cat', name: 'Health', color: '#fff', icon: '+' }],
      tags: [],
      settings: { homeTimezone: 'UTC', onboardingCompleted: true, reduceMotion: false },
      cardGame: {
        transactions: [{ id: 'earned', amount: 25, reason: 'habit-completion', createdAt: '2026-11-30T00:00:00Z' }],
        openedPacks: [{ id: 'old-pack', cardIds: ['one', 'two'], openedAt: '2026-11-30T00:00:00Z', cost: 100 }],
      },
    }))
    vi.stubGlobal('localStorage', storage)

    const migrated = loadData()

    expect(migrated.cardGame.transactions).toHaveLength(1)
    expect(migrated.cardGame.openedPacks[0]).toMatchObject({ id: 'old-pack', bannerId: LOB_BANNER_ID })
    expect(migrated.cardGame.pityByBanner).toEqual({})
    expect(migrated.cardGame.starterCardIds).toEqual([])
    expect(migrated.cardGame.craftingTransactions).toEqual([])
    expect(JSON.parse(storage.getItem(STORAGE_KEY) ?? 'null').cardGame.pityByBanner).toEqual({})
  })

  it('grants the bundled sample to new saves but not existing collections', () => {
    vi.stubGlobal('localStorage', memoryStorage())
    expect(loadData().cardGame.starterCardIds).toEqual(SAMPLE_CARD_IDS)
  })

  it('normalizes a saved best login streak and drops malformed crafting records', () => {
    const storage = memoryStorage()
    storage.setItem(STORAGE_KEY, JSON.stringify({
      schemaVersion: 3,
      habits: [], completions: {}, categories: [], tags: [],
      settings: { homeTimezone: 'UTC', onboardingCompleted: true, reduceMotion: false },
      cardGame: {
        transactions: [], openedPacks: [], starterCardIds: [], seasonCardIds: [], pityByBanner: {},
        dailyLogin: { lastVisitDate: null, streak: 4, lastClaimDate: null },
        craftingTransactions: [{ id: 'bad', kind: 'craft', cardId: 'x', rarity: 'unknown', shardAmount: 5, createdAt: '' }],
      },
    }))
    vi.stubGlobal('localStorage', storage)
    const migrated = loadData()
    expect(migrated.cardGame.dailyLogin.bestStreak).toBe(4)
    expect(migrated.cardGame.craftingTransactions).toEqual([])
  })
})
