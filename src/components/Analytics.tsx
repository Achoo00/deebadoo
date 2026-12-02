import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { todayKey } from '../lib/dates'
import { habitStats, levelFromXp } from '../lib/engine'
import { replayFor } from '../lib/store'

function Radar({ values, labels }: { values: number[]; labels: string[] }) {
  const size = 260
  const cx = size / 2
  const cy = size / 2
  const r = 95
  const point = (i: number, frac: number) => {
    const angle = (Math.PI * 2 * i) / values.length - Math.PI / 2
    return [cx + r * frac * Math.cos(angle), cy + r * frac * Math.sin(angle)] as const
  }
  if (values.length < 3) return <p className="muted">Radar needs at least 3 categories.</p>
  const poly = values.map((v, i) => point(i, Math.max(0, Math.min(1, v / 100))).join(',')).join(' ')
  return (
    <svg width={size} height={size} role="img" aria-label="Category radar chart">
      {[0.25, 0.5, 0.75, 1].map((f) => (
        <polygon key={f} points={values.map((_, i) => point(i, f).join(',')).join(' ')} fill="none" stroke="rgba(255,255,255,0.12)" />
      ))}
      {values.map((_, i) => {
        const [x, y] = point(i, 1)
        return <line key={i} x1={cx} y1={cy} x2={x} y2={y} stroke="rgba(255,255,255,0.12)" />
      })}
      <polygon points={poly} fill="rgba(232,182,76,0.22)" stroke="#e8b64c" strokeWidth={2} />
      {labels.map((l, i) => {
        const [x, y] = point(i, 1.18)
        return (
          <text key={i} x={x} y={y} fill="#9a94c7" fontSize={11} textAnchor="middle">{l}</text>
        )
      })}
    </svg>
  )
}

export default function Analytics() {
  const data = useStore((s) => s.data)
  const today = todayKey(data.settings.homeTimezone)
  const [includeArchived, setIncludeArchived] = useState(true)

  const { rows, totals, radarValues, radarLabels, catRows } = useMemo(() => {
    const rep = replayFor(data)
    const habits = data.habits.filter((h) => includeArchived || !h.archived)
    const rows = habits.map((h) => ({
      habit: h,
      stats: habitStats(h, data.completions, today, data.settings.homeTimezone),
      xp: rep.perHabit.get(h.id)?.total ?? 0,
    }))
    const totalCompletions = rows.reduce((s, r) => s + r.stats.totalCompletions, 0)
    const thisMonth = rows.reduce((s, r) => s + r.stats.completionsThisMonth, 0)
    const rates = rows.map((r) => r.stats.completionRate).filter((x): x is number => x !== null)
    const overallRate = rates.length ? rates.reduce((a, b) => a + b, 0) / rates.length : null

    const catRows = data.categories.map((c) => {
      const hs = data.habits.filter((h) => h.categoryIds.includes(c.id))
      return {
        category: c,
        habits: hs.length,
        completions: hs.reduce((s, h) => s + (habitStats(h, data.completions, today, data.settings.homeTimezone).totalCompletions), 0),
        xp: rep.perCategory.get(c.id) ?? 0,
      }
    })
    const maxXp = Math.max(0, ...catRows.map((c) => c.xp))
    return {
      rows,
      totals: { totalCompletions, thisMonth, overallRate },
      radarValues: catRows.map((c) => (maxXp > 0 ? (100 * c.xp) / maxXp : 0)),
      radarLabels: catRows.map((c) => c.category.name),
      catRows,
    }
  }, [data, includeArchived, today])

  return (
    <div>
      <section className="panel">
        <h2>Overview</h2>
        <div className="row">
          <div><strong style={{ fontSize: 26 }}>{totals.totalCompletions}</strong><div className="muted small">total completions</div></div>
          <div><strong style={{ fontSize: 26 }}>{totals.thisMonth}</strong><div className="muted small">completions this month</div></div>
          <div><strong style={{ fontSize: 26 }}>{totals.overallRate === null ? '—' : `${Math.round(totals.overallRate * 100)}%`}</strong><div className="muted small">avg completion rate</div></div>
          <div className="spacer" />
          <label><input type="checkbox" checked={includeArchived} onChange={(e) => setIncludeArchived(e.target.checked)} /> Include archived habits</label>
        </div>
      </section>

      <section className="panel">
        <h2>Per-habit performance</h2>
        {rows.length === 0 ? <p className="muted">No habits yet.</p> : (
          <table className="data">
            <thead><tr><th>Habit</th><th>Total</th><th>Rate</th><th>Streak</th><th>Longest</th><th>Last</th><th>XP</th></tr></thead>
            <tbody>
              {rows.map(({ habit, stats, xp }) => (
                <tr key={habit.id}>
                  <td>{habit.name}{habit.archived ? ' (archived)' : ''}</td>
                  <td>{stats.totalCompletions}</td>
                  <td>{stats.completionRate === null ? '—' : `${Math.round(stats.completionRate * 100)}%`}</td>
                  <td>{stats.currentStreak} {habit.frequency.period}{stats.currentStreak === 1 ? '' : 's'}</td>
                  <td>{stats.longestStreak}</td>
                  <td>{stats.lastCompletionDate ?? 'never'}{stats.daysSinceLast !== null && stats.daysSinceLast > 0 ? ` (${stats.daysSinceLast}d ago)` : ''}</td>
                  <td>{xp}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="panel">
        <h2>Categories</h2>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <Radar values={radarValues} labels={radarLabels} />
          <table className="data" style={{ flex: 1, minWidth: 260 }}>
            <thead><tr><th>Category</th><th>Habits</th><th>Completions</th><th>XP</th><th>Level</th></tr></thead>
            <tbody>
              {catRows.map(({ category, habits, completions, xp }) => (
                <tr key={category.id}>
                  <td><span style={{ color: category.color }}>{category.icon}</span> {category.name}</td>
                  <td>{habits}</td><td>{completions}</td><td>{xp}</td><td>{levelFromXp(xp).level}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="muted small">Radar values are normalized to the highest-XP category (= 100); raw XP is in the table.</p>
      </section>
    </div>
  )
}
