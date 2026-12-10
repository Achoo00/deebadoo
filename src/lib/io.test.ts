import { describe, expect, it } from 'vitest'
import { applyMerge, applyReplace, buildExport, parseImport } from './io'
import { defaultData } from './storage'
import { walletBalance } from './cards'

describe('Import validation (Spec §10)', () => {
  it('drops orphan completions that reference unknown habits', () => {
    const payload = {
      format: 'deebadoo-export',
      version: '2.0',
      exportedAt: '2026-11-30T00:00:00Z',
      metadata: { totalHabits: 1, totalCompletions: 2, dateRange: { from: '2026-11-01', to: '2026-11-01' } },
      habits: [
        {
          id: 'h1', name: 'Exercise', categoryIds: [], primaryCategoryId: null, tagIds: [],
          difficulty: 1, frequency: { period: 'day', target: 1 },
          createdAt: '2026-10-01T12:00:00Z', archived: false, inactiveRanges: [],
        },
      ],
      completions: { '2026-11-01': ['h1', 'ghost-habit'] },
      categories: [],
      tags: [],
    }
    const preview = parseImport(JSON.stringify(payload), defaultData())
    expect(preview.payload.completions['2026-11-01']).toEqual(['h1'])
    expect(preview.rejected.join(' ')).toMatch(/unknown habits/)
    expect(preview.counts.completions).toBe(1)
  })

  it('rejects a malformed file outright (all-or-nothing)', () => {
    expect(() => parseImport('{"version":"9.9"}', defaultData())).toThrow()
    expect(() => parseImport('not json', defaultData())).toThrow(/not valid JSON/)
  })

  it('exports card state in v3 and replaces it on import', () => {
    const data = defaultData()
    data.cardGame.transactions.push({
      id: 'reward-1',
      amount: 25,
      reason: 'habit-completion',
      createdAt: '2026-11-30T00:00:00Z',
    })
    data.cardGame.openedPacks.push({
      id: 'opened-1',
      bannerId: 'lob-starter',
      cardIds: ['one', 'two', 'three', 'four', 'five'],
      openedAt: '2026-11-30T00:00:00Z',
      cost: 100,
    })
    data.cardGame.pityByBanner['lob-starter'] = 4
    const exported = buildExport(data)
    const preview = parseImport(JSON.stringify(exported), defaultData())
    const replaced = applyReplace(defaultData(), preview.payload)
    expect(exported.version).toBe('3.0')
    expect(preview.counts).toMatchObject({ duelPoints: 25, openedPacks: 1, cardCopies: 10 })
    expect(walletBalance(replaced.cardGame.transactions)).toBe(25)
    expect(replaced.cardGame.pityByBanner['lob-starter']).toBe(4)
  })

  it('replacing from a v2 export initializes card-game state empty', () => {
    const data = defaultData()
    data.cardGame.transactions.push({
      id: 'reward-1',
      amount: 25,
      reason: 'habit-completion',
      createdAt: '2026-11-30T00:00:00Z',
    })
    const v2 = {
      format: 'deebadoo-export',
      version: '2.0',
      habits: [],
      completions: {},
      categories: [],
      tags: [],
    }
    const preview = parseImport(JSON.stringify(v2), data)
    const replaced = applyReplace(data, preview.payload)
    expect(replaced.cardGame).toMatchObject({
      transactions: [],
      openedPacks: [],
      pityByBanner: {},
      starterCardIds: [],
      seasonCardIds: [],
    })
    expect(replaced.cardGame.battlePass.seasonId).toMatch(/^\d{4}-\d{2}$/)
  })

  it('imports older v3 card state with default banner identity and pity progress', () => {
    const v3 = {
      format: 'deebadoo-export',
      version: '3.0',
      habits: [],
      completions: {},
      categories: [],
      tags: [],
      cardGame: {
        transactions: [],
        openedPacks: [{ id: 'legacy-pack', cardIds: ['one'], openedAt: '2026-11-30T00:00:00Z', cost: 100 }],
      },
    }

    const preview = parseImport(JSON.stringify(v3), defaultData())
    const imported = applyReplace(defaultData(), preview.payload)

    expect(imported.cardGame.openedPacks[0]).toMatchObject({ id: 'legacy-pack', bannerId: 'lob-starter' })
    expect(imported.cardGame.pityByBanner).toEqual({})
  })

  it('merges card transactions and opened packs idempotently', () => {
    const data = defaultData()
    data.cardGame.transactions.push({
      id: 'pack:opened-1',
      amount: -100,
      reason: 'pack-purchase',
      createdAt: '2026-11-30T00:00:00Z',
    })

    data.cardGame.openedPacks.push({
      id: 'opened-1',
      bannerId: 'lob-starter',
      cardIds: ['lob-card'],
      openedAt: '2026-11-30T00:00:00Z',
      cost: 100,
    })
    const payload = buildExport(data)
    const once = applyMerge(data, payload)
    const twice = applyMerge(once, payload)
    expect(twice.cardGame.transactions).toHaveLength(1)
    expect(twice.cardGame.openedPacks).toHaveLength(1)
    expect(walletBalance(twice.cardGame.transactions)).toBe(-100)
  })

  it('round-trips completion clawbacks and ten-pack bundle identity', () => {
    const data = defaultData()
    data.cardGame.transactions.push(
      { id: 'completion:h1:2026-12-09', amount: 25, reason: 'habit-completion', createdAt: '2026-12-09T10:00:00Z' },
      { id: 'clawback:completion:h1:2026-12-09', amount: -25, reason: 'completion-clawback', createdAt: '2026-12-09T11:00:00Z' },
      { id: 'bundle:bundle-1', amount: -900, reason: 'pack-purchase', createdAt: '2026-12-09T12:00:00Z' },
    )
    data.cardGame.openedPacks.push({
      id: 'pack-1',
      bundleId: 'bundle-1',
      bannerId: 'lob-starter',
      cardIds: ['one', 'two', 'three', 'four', 'five'],
      openedAt: '2026-12-09T12:00:00Z',
      cost: 100,
    })
    const exported = buildExport(data)
    const preview = parseImport(JSON.stringify(exported), defaultData())
    const replaced = applyReplace(defaultData(), preview.payload)
    expect(walletBalance(replaced.cardGame.transactions)).toBe(-900)
    expect(replaced.cardGame.openedPacks[0].bundleId).toBe('bundle-1')
    const merged = applyMerge(replaced, preview.payload)
    expect(merged.cardGame.transactions).toHaveLength(3)
    expect(merged.cardGame.openedPacks).toHaveLength(1)
  })

  it('merges banner pity without discarding the higher guarantee progress', () => {
    const current = defaultData()
    current.cardGame.pityByBanner['lob-starter'] = 3
    const imported = defaultData()
    imported.cardGame.pityByBanner['lob-starter'] = 7
    const merged = applyMerge(current, buildExport(imported))
    expect(merged.cardGame.pityByBanner['lob-starter']).toBe(7)
  })

  it('merges starter card IDs without duplicating them', () => {
    const current = defaultData()
    current.cardGame.starterCardIds = ['sample-one']
    const payload = buildExport(defaultData())
    payload.cardGame!.starterCardIds = ['sample-one', 'sample-two']

    expect(applyMerge(current, payload).cardGame.starterCardIds).toEqual(['sample-one', 'sample-two'])
  })

  it('round-trips and merges achievements, login best streak, and crafting history idempotently', () => {
    const current = defaultData()
    current.cardGame.transactions.push({
      id: 'achievement:checkins-10', amount: 50, reason: 'achievement-reward', createdAt: '2026-12-09T00:00:00Z',
    })
    current.cardGame.dailyLogin.bestStreak = 8
    current.cardGame.craftingTransactions.push({
      id: 'crafting-1', kind: 'dismantle', cardId: 'demo-001', rarity: 'Common', shardAmount: 1, createdAt: '2026-12-09T00:00:00Z',
    })
    const exportPayload = buildExport(current)
    const parsed = parseImport(JSON.stringify(exportPayload), defaultData())
    const replaced = applyReplace(defaultData(), parsed.payload)
    expect(replaced.cardGame.transactions[0].id).toBe('achievement:checkins-10')
    expect(replaced.cardGame.dailyLogin.bestStreak).toBe(8)
    expect(replaced.cardGame.craftingTransactions).toHaveLength(1)
    const merged = applyMerge(replaced, parsed.payload)
    expect(merged.cardGame.craftingTransactions).toHaveLength(1)
    expect(merged.cardGame.dailyLogin.bestStreak).toBe(8)
  })

  it('deduplicates repeated ledger IDs during replace import', () => {
    const data = defaultData()
    const payload = buildExport(data)
    payload.cardGame!.transactions = [
      { id: 'achievement:checkins-10', amount: 50, reason: 'achievement-reward', createdAt: '' },
      { id: 'achievement:checkins-10', amount: 500, reason: 'achievement-reward', createdAt: '' },
    ]
    const preview = parseImport(JSON.stringify(payload), data)
    const replaced = applyReplace(data, preview.payload)
    expect(preview.rejected.join(' ')).toMatch(/duplicate wallet transaction/)
    expect(walletBalance(replaced.cardGame.transactions)).toBe(50)
    expect(replaced.cardGame.transactions).toHaveLength(1)
  })
})
