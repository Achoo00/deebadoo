import { afterEach, describe, expect, it } from 'vitest'
import { dailyLoginReward, dailyLoginStatus, normalizeDailyLogin } from './dailyLogin'
import { useStore } from './store'
import { defaultData } from './storage'
import { todayKey } from './dates'
import { walletBalance } from './cards'

describe('Daily login rewards', () => {
  afterEach(() => useStore.setState({ data: defaultData(), saveError: false }))

  it('uses an escalating 100 to 300 Duel Point schedule', () => {
    expect([1, 2, 3, 4, 5, 6].map(dailyLoginReward)).toEqual([100, 150, 200, 250, 300, 300])
  })

  it('starts a streak on the first claim and prevents repeat claims', () => {
    const today = todayKey('UTC')
    const data = { ...defaultData(), settings: { ...defaultData().settings, homeTimezone: 'UTC' } }
    useStore.setState({ data })
    useStore.getState().claimDailyLoginReward(today)
    useStore.getState().claimDailyLoginReward(today)
    const state = useStore.getState().data.cardGame
    expect(state.dailyLogin.streak).toBe(1)
    expect(state.dailyLogin.bestStreak).toBe(1)
    expect(walletBalance(state.transactions)).toBe(100)
  })

  it('continues a streak on a consecutive day and resets after a miss', () => {
    const login = normalizeDailyLogin({
      lastVisitDate: '2026-12-08',
      streak: 3,
      bestStreak: 3,
      lastClaimDate: '2026-12-08',
    })
    expect(dailyLoginStatus(login, '2026-12-09').nextStreak).toBe(4)
    expect(dailyLoginStatus(login, '2026-12-10').nextStreak).toBe(1)
  })

  it('preserves the best streak after a lapse and only allows claims for today', () => {
    const login = normalizeDailyLogin({ lastVisitDate: '2026-12-08', streak: 7, bestStreak: 7, lastClaimDate: '2026-12-08' })
    expect(login.bestStreak).toBe(7)
    const today = todayKey('UTC')
    useStore.setState({ data: { ...defaultData(), settings: { ...defaultData().settings, homeTimezone: 'UTC' } } })
    expect(() => useStore.getState().claimDailyLoginReward('2026-01-01')).toThrow(/only be claimed for today/)
    expect(useStore.getState().data.cardGame.transactions).toHaveLength(0)
  })
})
