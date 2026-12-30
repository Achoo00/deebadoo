import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { replayFor, useStore } from '../lib/store'
import { addDays, diffDays, periodRange, prettyDate, todayKey } from '../lib/dates'
import { countInRange, effectiveTarget, habitStats, levelFromXp, xpForCompletion } from '../lib/engine'
import { completionReward } from '../lib/cards'
import Icon from './Icon'
import { dailyLoginStatus } from '../lib/dailyLogin'

type MissionPeriod = 'day' | 'week' | 'month'

const MISSION_PERIODS: Array<{ id: MissionPeriod; label: string }> = [
  { id: 'day', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
]

export default function Checklist({
  selectedDate,
  onDateChange,
}: {
  selectedDate?: string
  onDateChange?: (date: string) => void
}) {
  const data = useStore((s) => s.data)
  const toggleCompletion = useStore((s) => s.toggleCompletion)
  const bulkComplete = useStore((s) => s.bulkComplete)
  const claimDailyLoginReward = useStore((s) => s.claimDailyLoginReward)
  const today = todayKey(data.settings.homeTimezone)
  const [date, setDate] = useState(selectedDate ?? today)
  const [period, setPeriod] = useState<MissionPeriod>('day')
  const [confirmedIds, setConfirmedIds] = useState<Set<string>>(() => new Set())
  const [lockingIds, setLockingIds] = useState<Set<string>>(() => new Set())
  const [feedback, setFeedback] = useState<string | null>(null)
  const feedbackTimer = useRef<number | null>(null)
  const [lastLock, setLastLock] = useState<{ ids: string[]; date: string } | null>(null)
  const undoTimer = useRef<number | null>(null)
  const replay = useMemo(() => replayFor(data), [data])
  const overall = levelFromXp(replay.overall)

  useEffect(() => {
    if (selectedDate && selectedDate !== date) setDate(selectedDate)
  }, [selectedDate])

  useEffect(() => {
    setConfirmedIds(new Set())
  }, [date, period])

  const changeDate = (next: string) => {
    setDate(next)
    onDateChange?.(next)
  }

  // Keyboard day navigation (events dispatched from App, Spec §11 shortcuts).
  useEffect(() => {
    const prev = () => changeDate(addDays(date, -1))
    const next = () => {
      const nextDate = addDays(date, 1)
      if (nextDate <= todayKey(data.settings.homeTimezone)) changeDate(nextDate)
    }
    const goToday = () => changeDate(todayKey(data.settings.homeTimezone))
    window.addEventListener('deebadoo:prevday', prev)
    window.addEventListener('deebadoo:nextday', next)
    window.addEventListener('deebadoo:today', goToday)
    return () => {
      window.removeEventListener('deebadoo:prevday', prev)
      window.removeEventListener('deebadoo:nextday', next)
      window.removeEventListener('deebadoo:today', goToday)
    }
  }, [date, data.settings.homeTimezone])

  useEffect(() => () => {
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current)
    if (undoTimer.current !== null) window.clearTimeout(undoTimer.current)
  }, [])

  const active = data.habits.filter((h) => !h.archived)
  const isToday = date === today
  const periodCards = useMemo(() => active
    .filter((habit) => habit.frequency.period === period)
    .map((h) => {
      const range = periodRange(period, date)
      const count = countInRange(h, data.completions, range)
      const target = effectiveTarget(h, range)
      const doneOnDate = data.completions[date]?.includes(h.id) ?? false
      const stats = habitStats(h, data.completions, date, data.settings.homeTimezone)
      const category = data.categories.find((c) => c.id === h.primaryCategoryId)
      const xpReward = xpForCompletion(h, data.completions, date, data.settings.homeTimezone)
      return { h, count, target, doneOnDate, stats, range, category, xpReward }
    }),
  [active, data.completions, data.categories, date, period, today, data.settings.homeTimezone])

  const visibleCards = periodCards
  const tabs = MISSION_PERIODS.map((item) => ({
    ...item,
    count: active.filter((habit) => habit.frequency.period === item.id).length,
  }))

  const showFeedback = (message: string) => {
    setFeedback(message)
    if (feedbackTimer.current !== null) window.clearTimeout(feedbackTimer.current)
    feedbackTimer.current = window.setTimeout(() => setFeedback(null), 1900)
  }

  const lockMissions = (ids: string[], bulk = false) => {
    const uniqueIds = [...new Set(ids)]
    if (!uniqueIds.length) return
    setLockingIds((current) => new Set([...current, ...uniqueIds]))
    setConfirmedIds((current) => {
      const next = new Set(current)
      uniqueIds.forEach((id) => next.delete(id))
      return next
    })
    if (bulk) {
      const completedIds = uniqueIds.filter((id) => periodCards.some((card) => card.h.id === id && card.doneOnDate))
      const incompleteIds = uniqueIds.filter((id) => !periodCards.some((card) => card.h.id === id && card.doneOnDate))
      if (incompleteIds.length) bulkComplete(date, incompleteIds)
      completedIds.forEach((id) => toggleCompletion(id, date))
    } else uniqueIds.forEach((id) => toggleCompletion(id, date))
    showFeedback(uniqueIds.length === 1 ? 'Mission locked in' : `${uniqueIds.length} missions locked in`)
    setLastLock({ ids: uniqueIds, date })
    if (undoTimer.current !== null) window.clearTimeout(undoTimer.current)
    undoTimer.current = window.setTimeout(() => setLastLock(null), 10000)
    window.setTimeout(() => {
      setLockingIds((current) => {
        const next = new Set(current)
        uniqueIds.forEach((id) => next.delete(id))
        return next
      })
    }, 720)
  }

  const confirmOrLock = (id: string) => {
    if (confirmedIds.has(id)) {
      lockMissions([id])
      return
    }
    setConfirmedIds((current) => new Set(current).add(id))
  }

  const confirmedVisible = visibleCards.filter((card) => confirmedIds.has(card.h.id))
  const eligibleVisible = visibleCards.filter((card) => !card.doneOnDate)
  const handleBulkConfirm = () => {
    if (confirmedVisible.length) {
      lockMissions(confirmedVisible.map((card) => card.h.id), true)
      return
    }
    setConfirmedIds((current) => new Set([...current, ...eligibleVisible.map((card) => card.h.id)]))
  }

  return (
    <div className="checklist-page">
      <section className="panel checklist-roster mission-board">
        <div className="mission-board-header">
          <div className="mission-xp-summary">
            <div className="mission-level-plaque" aria-label={`Level ${overall.level}`}>
              <span>{overall.level}</span>
            </div>
            <div className="mission-xp-bar-copy">
              <div className="mission-xp-labels">
                <span className="mission-level-title">LEVEL {overall.level} <i>·</i> Apprentice Duelist</span>
                <strong>{overall.intoLevel.toLocaleString()} / {overall.costOfNext.toLocaleString()} XP <small>{replay.overall.toLocaleString()} total XP</small></strong>
              </div>
              <div className="progress mission-xp-progress" role="progressbar" aria-label={`XP progress to level ${overall.level + 1}`} aria-valuemin={0} aria-valuemax={overall.costOfNext} aria-valuenow={overall.intoLevel} aria-valuetext={`${overall.intoLevel} of ${overall.costOfNext} XP toward level ${overall.level + 1}`}>
                <div style={{ width: `${Math.round(overall.progress * 100)}%` }} />
              </div>
            </div>
          </div>
        </div>

        <div className="mission-layout">
          <nav className="mission-period-nav" aria-label="Mission period">
            {tabs.map((item) => {
              const range = periodRange(item.id, date)
              const currentRange = item.id === 'day' ? range : periodRange(item.id, today)
              const label = item.id === 'day'
                ? prettyDate(date)
                : currentRange.end === today
                  ? 'Ends today'
                  : `${diffDays(currentRange.end, today) + 1} days left`
              const isActive = period === item.id
              return (
                <div key={item.id} className={`mission-period-item${isActive ? ' active' : ''}`}>
                  <button
                    className={`mission-period-tab${isActive ? ' active' : ''}`}
                    aria-pressed={isActive}
                    onClick={() => setPeriod(item.id)}
                  >
                    <span>{item.label} Missions</span>
                    <small>{item.count} {item.count === 1 ? 'mission' : 'missions'}</small>
                    {!isActive && <small className="mission-period-date"><Icon name="clock" size={13} />{label}</small>}
                  </button>
                  {isActive && (
                    <div className="mission-active-date-row">
                      <small className="mission-period-date"><Icon name="clock" size={13} />{label}</small>
                    </div>
                  )}
                </div>
              )
            })}
          </nav>

          <div className="mission-list-panel">
            <div className="row checklist-controls mission-list-controls">
              <button
                className="btn mission-bulk-confirm"
                disabled={confirmedVisible.length === 0 && eligibleVisible.length === 0}
                onClick={handleBulkConfirm}
              >
                {confirmedVisible.length ? `Lock in ${confirmedVisible.length} mission${confirmedVisible.length === 1 ? '' : 's'}` : 'Confirm all shown'}
              </button>
              <div className="mission-date-controls">
                <button className="btn secondary date-blade" aria-label="Navigate to previous day" title="Navigate to previous day" onClick={() => changeDate(addDays(date, -1))}>‹</button>
                <button className="btn secondary date-blade" aria-label="Navigate to next day" title="Navigate to next day" onClick={() => changeDate(addDays(date, 1))} disabled={isToday}>›</button>
                {!isToday && <button className="btn secondary today-link" onClick={() => changeDate(today)}>Today</button>}
              </div>
            </div>

            {visibleCards.map(({ h, count, target, doneOnDate, stats, category, xpReward }) => {
              const confirmed = confirmedIds.has(h.id)
              const locking = lockingIds.has(h.id)
              return (
                <article
                  className={'habit-card habit-ledger-row mission-row' + (doneOnDate ? ' is-done' : '') + (confirmed ? ' is-confirmed' : '') + (locking ? ' is-locking' : '')}
                  key={h.id}
                  style={{ '--attribute-color': category?.color ?? 'var(--edge)' } as CSSProperties}
                >
                  <button
                    type="button"
                    className="mission-row-action"
                    aria-pressed={confirmed}
                    disabled={locking}
                    aria-label={confirmed
                      ? `Lock in ${h.name} on ${date}`
                      : `Confirm ${doneOnDate ? 'undo for ' : ''}${h.name} on ${date}`}
                    onClick={() => confirmOrLock(h.id)}
                  >
                    <span className="mission-row-copy">
                      <span className="mission-entry-heading">
                        <strong className="habit-entry-title">{h.name}</strong>
                      </span>
                      <span className="mission-meta-row">
                        <span className="mission-streak" aria-label={`${stats.currentStreak} ${period} streak`}><span aria-hidden="true">🔥</span> {stats.currentStreak}</span>
                        {category && <span className="habit-attribute"><i>{category.icon}</i> {category.name}</span>}
                        <span className="mission-count">{count} / {target}</span>
                      </span>
                      {target > 1 && <span className="mission-row-progress" aria-hidden="true"><span style={{ width: `${Math.min(100, count / target * 100)}%` }} /></span>}
                      {confirmed && <span className="mission-confirm-prompt">Confirmed · click again to lock in</span>}
                      {locking && <span className="mission-confirm-prompt mission-lock-prompt">Locked in</span>}
                    </span>
                    <span className="mission-reward-zone">
                      <span className="mission-rewards" role="group" aria-label={`Rewards: ${xpReward} XP and ${completionReward(h.difficulty)} Duel Points`}>
                        <span className="mission-reward mission-reward-xp" title={`${xpReward} XP`}>
                          <Icon name="sparkles" size={15} /><small>{xpReward} XP</small>
                        </span>
                        <span className="mission-reward mission-reward-dp" title={`${completionReward(h.difficulty)} Duel Points`}>
                          <span className="mission-dp-icon" aria-hidden="true">◆</span><small>{completionReward(h.difficulty)} DP</small>
                        </span>
                      </span>
                      <span className="mission-seal" aria-hidden="true">
                        {(confirmed || doneOnDate) && <span className="mission-seal-check">✓</span>}
                      </span>
                    </span>
                  </button>
                  {confirmed && <button type="button" className="mission-undo" aria-label={`Undo confirmation for ${h.name}`} onClick={() => setConfirmedIds((current) => { const next = new Set(current); next.delete(h.id); return next })}>Undo</button>}
                </article>
              )
            })}
            {visibleCards.length === 0 && (
              <p className="mission-empty muted">
                {periodCards.length === 0
                  ? `No ${period} missions yet. Add a habit with a ${period} target in the Lineup.`
                  : 'Everything shown is complete for this period.'}
              </p>
            )}
            {feedback && <div className="field-feedback checklist-feedback" role="status" aria-live="polite">{feedback}</div>}
            {lastLock && (
              <div className="mission-undo-toast" role="status">
                <span>{lastLock.ids.length === 1 ? 'Mission locked in.' : `${lastLock.ids.length} missions locked in.`}</span>
                <button type="button" className="btn secondary mission-undo-action" onClick={() => {
                  lastLock.ids.forEach((id) => toggleCompletion(id, lastLock.date))
                  setLastLock(null)
                  showFeedback('Undone')
                }}>Undo</button>
                <button type="button" className="mission-undo-dismiss" aria-label="Dismiss undo" onClick={() => setLastLock(null)}>×</button>
              </div>
            )}
          </div>
        </div>
        {(() => { const login = dailyLoginStatus(data.cardGame.dailyLogin, today); const pct = Math.min(100, (login.streak % 7) / 7 * 100); return (
          <div className="daily-bonus-track">
            <span className="daily-bonus-label">Daily Bonus</span>
            <span className="daily-bonus-rail" aria-hidden="true">
              <span className="daily-bonus-fill" style={{ width: pct + '%' }} />
              <span className="daily-bonus-node" style={{ left: '36%' }} />
              <span className="daily-bonus-node is-dim" style={{ left: '72%' }} />
            </span>
            <button type="button" className="daily-bonus-claim" disabled={login.claimed} onClick={() => claimDailyLoginReward(today)}>
              {login.claimed ? 'Claimed' : `Claim ${login.reward} DP`}
            </button>
          </div> ) })()}
      </section>
    </div>
  )
}
