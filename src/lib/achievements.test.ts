import { afterEach, describe, expect, it } from 'vitest'
import { achievementProgress } from './achievements'
import { DEMO_CARDS, walletBalance } from './cards'
import { defaultData } from './storage'
import { useStore } from './store'

describe('milestone achievements', () => {
  afterEach(() => useStore.setState({ data: defaultData(), saveError: false }))

  it('tracks one-time habit, streak, and distinct-card milestones', () => {
    const data = defaultData()
    data.completions = Object.fromEntries(Array.from({ length: 10 }, (_, index) => [`2026-01-${String(index + 1).padStart(2, '0')}`, ['habit']]))
    data.cardGame.dailyLogin.bestStreak = 7
    data.cardGame.starterCardIds = Array.from({ length: 10 }, (_, index) => `owned-${index}`)
    const progress = achievementProgress(data, DEMO_CARDS)
    expect(progress.find((item) => item.achievement.id === 'checkins-10')?.eligible).toBe(true)
    expect(progress.find((item) => item.achievement.id === 'login-7')?.eligible).toBe(true)
    expect(progress.find((item) => item.achievement.id === 'collection-10')?.eligible).toBe(true)
    expect(progress.find((item) => item.achievement.id === 'collection-30')?.eligible).toBe(false)
  })

  it('pays each eligible achievement once and rejects unreached rewards', () => {
    const data = defaultData()
    data.completions = Object.fromEntries(Array.from({ length: 10 }, (_, index) => [`2026-01-${String(index + 1).padStart(2, '0')}`, ['habit']]))
    useStore.setState({ data })
    const store = useStore.getState()
    expect(() => store.claimAchievement('checkins-25', DEMO_CARDS)).toThrow(/not been reached/)
    store.claimAchievement('checkins-10', DEMO_CARDS)
    useStore.getState().claimAchievement('checkins-10', DEMO_CARDS)
    const cardGame = useStore.getState().data.cardGame
    expect(cardGame.transactions.filter((transaction) => transaction.id === 'achievement:checkins-10')).toHaveLength(1)
    expect(walletBalance(cardGame.transactions)).toBe(50)
    expect(achievementProgress(useStore.getState().data, DEMO_CARDS).find((item) => item.achievement.id === 'checkins-10')?.claimed).toBe(true)
  })

  it('unlocks the first SR+ milestone only when an owned known card qualifies', () => {
    const data = defaultData()
    data.cardGame.openedPacks = [{ id: 'p1', bannerId: 'demo-starter', cardIds: ['demo-015'], openedAt: new Date().toISOString(), cost: 100 }]
    expect(achievementProgress(data, DEMO_CARDS).find((item) => item.achievement.id === 'first-sr-plus')?.eligible).toBe(true)
  })
})
