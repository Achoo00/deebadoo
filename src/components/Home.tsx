import { useMemo } from 'react'
import { levelFromXp } from '../lib/engine'
import { prettyDate, periodRange, todayKey } from '../lib/dates'
import { replayFor, useStore } from '../lib/store'
import Icon from './Icon'
import LevelEmblem from './LevelEmblem'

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

    </div>
  )
}
