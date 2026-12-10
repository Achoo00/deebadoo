import { useMemo } from 'react'
import { levelFromXp } from '../lib/engine'
import { prettyDate, periodRange, todayKey } from '../lib/dates'
import { replayFor, useStore } from '../lib/store'
import Icon from './Icon'
import LevelEmblem from './LevelEmblem'
import { battlePassName, currentBattlePass, nextBattlePassTier, reachedTier, rewardLabel, seasonDaysRemaining } from '../lib/battlePass'
import { dailyLoginStatus } from '../lib/dailyLogin'

export default function Home() {
  const data = useStore((s) => s.data)
  const today = todayKey(data.settings.homeTimezone)
  const activeHabits = data.habits.filter((habit) => !habit.archived)
  const completedToday = activeHabits.filter((habit) => data.completions[today]?.includes(habit.id))
  const trackedIds = new Set(data.habits.map((habit) => habit.id))
  const week = periodRange('week', today)
  const completedThisWeek = Object.entries(data.completions).reduce((total, [date, ids]) => {
    if (date < week.start || date > today) return total
    return total + ids.filter((id) => trackedIds.has(id)).length
  }, 0)
  const totalCompletions = Object.values(data.completions).reduce(
    (total, ids) => total + ids.filter((id) => trackedIds.has(id)).length,
    0,
  )
  const rep = useMemo(() => replayFor(data), [data])
  const level = levelFromXp(rep.overall)
  const progress = activeHabits.length ? Math.round((completedToday.length / activeHabits.length) * 100) : 0
  const battlePass = currentBattlePass(data.cardGame, today)
  const nextTier = nextBattlePassTier(battlePass)
  const battlePassReached = reachedTier(battlePass)
  const battlePassDaysRemaining = seasonDaysRemaining(today)
  const claimDailyLoginReward = useStore((s) => s.claimDailyLoginReward)
  const loginStatus = dailyLoginStatus(data.cardGame.dailyLogin, today)

  return (
    <div className="home-dashboard">
      <section className="home-hero" aria-label="Daily mission progress">
        <div className="home-orbit" aria-hidden="true"><span /></div>
        <div className="home-hero-content">
          <p className="home-kicker">
            <span className="home-kicker-icon"><Icon name="target" size={14} /></span>
            DAILY MISSION <i /> {prettyDate(today)}
          </p>
          <div className="home-score">
            <strong>{completedToday.length}<span> / {activeHabits.length}</span></strong>
            <div>
              <span className="home-overline">OBJECTIVES COMPLETE</span>
              <span className="home-score-caption">
                {activeHabits.length === 0 ? 'No active missions assigned' : `${activeHabits.length} active routines`}
              </span>
            </div>
          </div>
          <div className="home-progress" role="progressbar" aria-label="Daily mission completion" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
            <span style={{ width: `${progress}%` }} />
          </div>
          <span className="home-progress-caption">{progress}% COMPLETE</span>
        </div>
      </section>

      <section className="home-overview" aria-label="Your habit overview">
        <article className="home-stat">
          <span className="home-stat-icon"><Icon name="habits" size={21} /></span>
          <div><strong>{activeHabits.length}</strong><span>active habits</span></div>
        </article>
        <article className="home-stat">
          <span className="home-stat-icon"><Icon name="calendar" size={21} /></span>
          <div><strong>{completedThisWeek}</strong><span>completions this week</span></div>
        </article>
        <article className="home-stat">
          <span className="home-stat-icon"><Icon name="target" size={21} /></span>
          <div><strong>{totalCompletions}</strong><span>all-time completions</span></div>
        </article>
        <article className="home-stat home-stat-xp">
          <span className="home-stat-icon"><LevelEmblem level={level.level} size={21} /></span>
          <div><strong>LV {level.level}</strong><span>{rep.overall.toLocaleString()} total XP</span></div>
          <a href="#xp" aria-label="View XP and levels">→</a>
        </article>
      </section>

      <section className="home-daily-login" aria-label="Daily login reward">
        <div>
          <p className="eyebrow">DAILY LOGIN · {prettyDate(today).toUpperCase()}</p>
          <strong>{loginStatus.claimed ? `${loginStatus.streak}-day streak claimed` : `${loginStatus.nextStreak}-day streak ready`}</strong>
        </div>
        <div className="home-daily-login-reward">
          <span>NEXT REWARD</span>
          <b>{loginStatus.reward} Duel Points</b>
        </div>
        <button
          className="btn"
          onClick={() => claimDailyLoginReward(today)}
          disabled={loginStatus.claimed}
        >
          {loginStatus.claimed ? 'Claimed today' : 'Claim reward'}
        </button>
      </section>

      <a className="home-battle-pass" href="#cards" aria-label="Open the Battle Pass">
        <div>
          <p className="eyebrow">BATTLE PASS · {battlePassName(battlePass.seasonId).toUpperCase()}</p>
          <strong>{nextTier ? `Tier ${nextTier.tier}: ${rewardLabel(nextTier.reward)}` : 'All 30 tiers complete'}</strong>
        </div>
        <div className="home-battle-pass-progress">
          <span>{battlePass.xp} XP · Tier {battlePassReached}/30 · {battlePassDaysRemaining}d left</span>
          {nextTier && (
            <div className="progress" role="progressbar" aria-label="Battle Pass progress" aria-valuemin={0} aria-valuemax={nextTier.xpRequired} aria-valuenow={Math.min(battlePass.xp, nextTier.xpRequired)}>
              <span style={{ width: `${Math.min(100, battlePass.xp / nextTier.xpRequired * 100)}%` }} />
            </div>
          )}
        </div>
        <b aria-hidden="true">→</b>
      </a>

    </div>
  )
}
