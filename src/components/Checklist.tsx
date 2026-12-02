import { useEffect, useMemo, useState, type CSSProperties } from 'react'
import { useStore } from '../lib/store'
import { addDays, periodRange, prettyDate, rangeDays, todayKey, weekdayOf } from '../lib/dates'
import { countInRange, effectiveTarget, habitStats } from '../lib/engine'

export default function Checklist() {
  const data = useStore((s) => s.data)
  const toggleCompletion = useStore((s) => s.toggleCompletion)
  const bulkComplete = useStore((s) => s.bulkComplete)
  const today = todayKey(data.settings.homeTimezone)
  const [date, setDate] = useState(today)
  const [onlyIncomplete, setOnlyIncomplete] = useState(false)
  const [burst, setBurst] = useState<string | null>(null) // habit id currently celebrating

  // Keyboard day navigation (events dispatched from App, Spec §11 shortcuts)
  useEffect(() => {
    const prev = () => setDate((d) => addDays(d, -1))
    const next = () =>
      setDate((d) => {
        const n = addDays(d, 1)
        return n > todayKey(data.settings.homeTimezone) ? d : n
      })
    const goToday = () => setDate(todayKey(data.settings.homeTimezone))
    window.addEventListener('deebadoo:prevday', prev)
    window.addEventListener('deebadoo:nextday', next)
    window.addEventListener('deebadoo:today', goToday)
    return () => {
      window.removeEventListener('deebadoo:prevday', prev)
      window.removeEventListener('deebadoo:nextday', next)
      window.removeEventListener('deebadoo:today', goToday)
    }
  }, [data.settings.homeTimezone])

  const active = data.habits.filter((h) => !h.archived)
  const isToday = date === today

  const cards = useMemo(() => {
    return active
      .map((h) => {
        const range = periodRange(h.frequency.period, date)
        const count = countInRange(h, data.completions, range)
        const target = effectiveTarget(h, range)
        const doneToday = data.completions[date]?.includes(h.id) ?? false
        const stats = habitStats(h, data.completions, today, data.settings.homeTimezone)
        return { h, count, target, doneToday, met: count >= target, stats, range }
      })
      .filter((c) => !onlyIncomplete || !c.met)
  }, [active, data.completions, date, onlyIncomplete, today, data.settings.homeTimezone])

  const outstanding = cards.filter((c) => !c.met && c.range.end >= today).length

  // Heatmap: last 20 weeks ending with the current week.
  const heatDays = useMemo(() => {
    const end = addDays(periodRange('week', today).end, 0)
    const start = addDays(end, -139)
    return rangeDays(start, end).map((d) => ({
      date: d,
      count: Object.values(data.completions[d] ?? []).length
        ? (data.completions[d] ?? []).length
        : 0,
      future: d > today,
    }))
  }, [data.completions, today])

  // Weekly summary: this week + previous 3
  const weeks = useMemo(() => {
    return [0, 1, 2, 3].map((i) => {
      const range = periodRange('week', addDays(today, -7 * i))
      let completions = 0
      let expected = 0
      for (const h of active) {
        completions += countInRange(h, data.completions, range)
        expected += effectiveTarget(h, range)
      }
      return { range, completions, expected }
    })
  }, [active, data.completions, today])

  return (
    <div>
      <section className="panel">
        <div className="row">
          <button className="btn secondary" onClick={() => setDate(addDays(date, -1))}>← Prev day</button>
          <h2 style={{ margin: 0 }}>{isToday ? 'Today' : prettyDate(date)}</h2>
          <button className="btn secondary" disabled={isToday} onClick={() => setDate(addDays(date, 1))}>Next day →</button>
          {!isToday && <button className="btn secondary" onClick={() => setDate(today)}>Jump to today</button>}
          <div className="spacer" />
          <span className="muted small">{weekdayOf(date)} · {date}</span>
        </div>
        <p className="muted">
          {active.length === 0
            ? 'No habits yet — create your first one in the Habits tab.'
            : `${outstanding} outstanding for this date's periods · ${cards.filter((c) => c.doneToday).length} completed on this date`}
        </p>
        <div className="row" style={{ marginBottom: 12 }}>
          <label>
            <input type="checkbox" checked={onlyIncomplete} onChange={(e) => setOnlyIncomplete(e.target.checked)} /> Show only incomplete
          </label>
          <button
            className="btn"
            disabled={cards.length === 0}
            onClick={() => bulkComplete(date, cards.map((c) => c.h.id))}
          >
            Complete all shown for this date
          </button>
        </div>

        {cards.map(({ h, count, target, doneToday, stats }) => {
          const primary = data.categories.find((c) => c.id === h.primaryCategoryId)
          return (
            <div className={'habit-card' + (doneToday ? ' is-done' : '') + (burst === h.id ? ' just-done' : '')} key={h.id}>
              <span className="toggle-wrap">
                <button
                  className={'toggle' + (doneToday ? ' on' : '')}
                  aria-label={`Toggle ${h.name} on ${date}`}
                  onClick={() => {
                    if (!doneToday) {
                      setBurst(h.id)
                      window.setTimeout(() => setBurst((b) => (b === h.id ? null : b)), 750)
                    }
                    toggleCompletion(h.id, date)
                  }}
                >
                  {doneToday ? '✓' : ''}
                </button>
                {burst === h.id && (
                  <span className="burst" aria-hidden>
                    {Array.from({ length: 8 }).map((_, i) => (
                      <i key={i} style={{ '--a': `${i * 45}deg` } as CSSProperties} />
                    ))}
                  </span>
                )}
              </span>
              <div className="grow">
                <div className="row">
                  <strong>{h.name}</strong>
                  {primary && <span className="pill" style={{ color: primary.color, borderColor: primary.color }}>{primary.icon} {primary.name}</span>}
                  {h.scheduledDays && (
                    <span className="pill hot">
                      {h.scheduledDays.join('/')}
                      {!h.scheduledDays.includes(weekdayOf(date)) && ' · offset day (½ XP)'}
                    </span>
                  )}
                  <span className="pill">{h.frequency.target}× / {h.frequency.period}</span>
                  <span className="pill">difficulty {h.difficulty}</span>
                  {h.estimatedTimeMinutes && <span className="pill">~{h.estimatedTimeMinutes} min</span>}
                </div>
                <div className="progress" aria-hidden>
                  <div style={{ width: `${Math.min(100, (count / Math.max(1, target)) * 100)}%` }} />
                </div>
                <p className="muted small" style={{ margin: '6px 0 0' }}>
                  {count} / {target} this {h.frequency.period}
                  {stats.lastCompletionDate
                    ? ` · last completed ${stats.lastCompletionDate} (${stats.daysSinceLast === 0 ? 'today' : stats.daysSinceLast === 1 ? 'yesterday' : `${stats.daysSinceLast} days ago`})`
                    : ' · never completed'}
                  {` · streak ${stats.currentStreak} ${h.frequency.period}${stats.currentStreak === 1 ? '' : 's'}`}
                </p>
              </div>
            </div>
          )
        })}
        {cards.length === 0 && active.length > 0 && (
          <p className="ok">Everything shown is complete for this date. 🎉</p>
        )}
      </section>

      <section className="panel">
        <h2>Heatmap — last 20 weeks</h2>
        <div className="heatmap" role="img" aria-label="Completion heatmap for the last 20 weeks">
          {heatDays.map((d) => (
            <div
              key={d.date}
              title={`${d.date}: ${d.count} completions`}
              className={'heat ' + (d.future ? '' : d.count === 0 ? '' : d.count === 1 ? 'l1' : d.count === 2 ? 'l2' : d.count === 3 ? 'l3' : 'l4')}
              onClick={() => { if (!d.future) setDate(d.date) }}
              style={{ cursor: d.future ? 'default' : 'pointer' }}
            />
          ))}
        </div>
        <p className="muted small">Click a day to jump to it. Intensity = completions that day.</p>
      </section>

      <section className="panel">
        <h2>Weekly summary</h2>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Week of</th><th>Completions</th><th>Expected (targets)</th></tr></thead>
            <tbody>
              {weeks.map((w, i) => (
                <tr key={w.range.start}>
                  <td>{w.range.start}{i === 0 ? ' (this week, in progress)' : ''}</td>
                  <td>{w.completions}</td>
                  <td>{w.expected}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
