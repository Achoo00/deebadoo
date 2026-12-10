import { describe, expect, it } from 'vitest'
import {
  battlePassName,
  battlePassTiers,
  normalizeBattlePass,
  reachedTier,
  seasonIdForDate,
  SEASON_CARD_ID,
} from './battlePass'
import { defaultData } from './storage'
import { useStore } from './store'
import { todayKey } from './dates'
import { walletBalance } from './cards'

describe('Battle Pass', () => {
  it('uses calendar month seasons and creates a 30-tier track', () => {
    expect(seasonIdForDate('2026-12-09')).toBe('2026-12')
    expect(battlePassName('2026-12')).toBe('December 2026')
    expect(battlePassTiers()).toHaveLength(30)
    expect(battlePassTiers()[29].xpRequired).toBe(1500)
  })

  it('rolls over progress and preserves claimed season cards only within the active season', () => {
    const pass = normalizeBattlePass({
      seasonId: '2026-11',
      xp: 500,
      claimedTiers: [1, 2],
      earnedCompletionIds: ['completion-old'],
    }, '2026-12')
    expect(pass).toEqual({
      seasonId: '2026-12',
      xp: 0,
      claimedTiers: [],
      earnedCompletionIds: [],
    })
  })

  it('awards pass XP once per completion and reports the current tier', () => {
    const today = todayKey('UTC')
    const data = {
      ...defaultData(),
      habits: [{
        id: 'habit-1',
        name: 'Walk',
        categoryIds: [],
        primaryCategoryId: null,
        tagIds: [],
        difficulty: 1,
        frequency: { period: 'day' as const, target: 1 },
        createdAt: new Date().toISOString(),
        archived: false,
        inactiveRanges: [],
      }],
      settings: { ...defaultData().settings, homeTimezone: 'UTC' },
    }
    useStore.setState({ data })
    useStore.getState().toggleCompletion('habit-1', today)
    useStore.getState().toggleCompletion('habit-1', today)
    useStore.getState().toggleCompletion('habit-1', today)
    const pass = useStore.getState().data.cardGame.battlePass
    expect(pass.xp).toBe(10)
    expect(pass.earnedCompletionIds).toHaveLength(1)
  })

  it('claims Duel Points once and adds the tier-30 season card', () => {
    const today = todayKey('UTC')
    const base = defaultData()
    base.settings.homeTimezone = 'UTC'
    base.cardGame.battlePass = {
      seasonId: seasonIdForDate(today),
      xp: 1500,
      claimedTiers: [],
      earnedCompletionIds: [],
    }
    useStore.setState({ data: base })
    useStore.getState().claimBattlePassTier(1)
    useStore.getState().claimBattlePassTier(1)
    useStore.getState().claimBattlePassTier(30)
    useStore.getState().claimBattlePassTier(30)
    const state = useStore.getState().data.cardGame
    expect(state.battlePass.claimedTiers).toEqual([1, 30])
    expect(state.transactions.filter((transaction) => transaction.reason === 'battle-pass-reward')).toHaveLength(1)
    expect(walletBalance(state.transactions)).toBe(25)
    expect(state.seasonCardIds).toEqual([SEASON_CARD_ID])
  })

  it('finds reached tiers only at exact thresholds', () => {
    expect(reachedTier({ seasonId: '2026-12', xp: 49, claimedTiers: [], earnedCompletionIds: [] })).toBe(0)
    expect(reachedTier({ seasonId: '2026-12', xp: 50, claimedTiers: [], earnedCompletionIds: [] })).toBe(1)
  })
})
