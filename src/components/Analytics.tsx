import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import { addDays, parseKey, periodRange, rangeDays, todayKey } from '../lib/dates'
import { countInRange, effectiveTarget, habitStats, levelFromXp } from '../lib/engine'
import { replayFor } from '../lib/store'
import { analyticsForPeriod, type AnalyticsPeriod } from '../lib/analytics'

function percentage(rate: number | null): string {
  return rate === null ? '—' : `${Math.round(rate * 100)}%`
}

function formatGoal(value: number): string {
  return new Intl.NumberFormat('en-CA', { maximumFractionDigits: 1 }).format(value)
}

function shortDate(key: string): string {
  return parseKey(key).toLocaleDateString('en-CA', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  })
}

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
      <polygon points={poly} fill="rgba(169,204,43,0.18)" stroke="var(--gold)" strokeWidth={2} />
      {labels.map((l, i) => {
        const [x, y] = point(i, 1.18)
        return (
          <text key={i} x={x} y={y} fill="var(--muted)" fontSize={11} textAnchor="middle">{l}</text>
        )
      })}
    </svg>
  )
}

function PeriodTrendChart({
  trend,
  period,
  averageRate,
}: {
  trend: Array<{ range: { start: string; end: string }; rate: number | null; isCurrent: boolean }>
  period: AnalyticsPeriod
  averageRate: number | null
}) {
  const width = 660
  const height = 220
  const left = 44
  const right = 18
  const top = 20
  const bottom = 178
  const chartHeight = bottom - top
  const chartWidth = width - left - right
  const maxRate = Math.max(1, averageRate ?? 0, ...trend.map((point) => point.rate ?? 0))
  const scaleMax = Math.ceil(maxRate * 4) / 4
  const slot = chartWidth / trend.length
  const barWidth = Math.min(34, slot * 0.56)
  const y = (rate: number) => bottom - (rate / scaleMax) * chartHeight
  const averageY = averageRate === null ? null : y(averageRate)
  const periodName = period === 'week' ? 'week' : 'month'

  return (
    <div className="analytics-trend">
      <div className="analytics-trend-heading">
        <h3>Recent {period === 'week' ? 'weeks' : 'months'}</h3>
        <span className="muted small">Progress at the same point in each period</span>
      </div>
      <div className="analytics-chart-scroll">
        <svg
          className="analytics-chart"
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label={`Completion progress for the last ${trend.length - 1} ${periodName}s and the current ${periodName}; average ${percentage(averageRate)}`}
        >
          {[0, 1, 2, 3, 4].map((step) => {
            const rate = (scaleMax * step) / 4
            const yPos = y(rate)
            return (
              <g key={step}>
                <line x1={left} x2={width - right} y1={yPos} y2={yPos} className="analytics-chart-grid" />
                <text x={left - 8} y={yPos + 3} textAnchor="end" className="analytics-chart-axis">
                  {Math.round(rate * 100)}%
                </text>
              </g>
            )
          })}
          {averageY !== null && (
            <>
              <line
                x1={left}
                x2={width - right}
                y1={averageY}
                y2={averageY}
                className="analytics-chart-average"
              />
              <text x={width - right - 3} y={averageY - 5} textAnchor="end" className="analytics-chart-average-label">
                Avg {percentage(averageRate)}
              </text>
            </>
          )}
          {trend.map((point, index) => {
            const x = left + slot * (index + 0.5)
            const pointY = point.rate === null ? bottom : y(point.rate)
            const label = point.isCurrent
              ? 'Now'
              : period === 'week'
                ? shortDate(point.range.start)
                : parseKey(point.range.start).toLocaleDateString('en-CA', { month: 'short', timeZone: 'UTC' })
            const tooltip = point.rate === null
              ? `No goal data for ${periodName} beginning ${point.range.start}`
              : `${point.isCurrent ? 'Current' : 'Period beginning ' + point.range.start}: ${percentage(point.rate)} of goal`
            return (
              <g key={point.range.start}>
                <title>{tooltip}</title>
                {point.rate !== null && (
                  <>
                    <rect
                      x={x - barWidth / 2}
                      y={pointY}
                      width={barWidth}
                      height={Math.max(1, bottom - pointY)}
                      rx={2}
                      className={point.isCurrent ? 'analytics-chart-bar current' : 'analytics-chart-bar'}
                    />
                    <text
                      x={x}
                      y={Math.max(top + 10, pointY - 5)}
                      textAnchor="middle"
                      className="analytics-chart-value"
                    >
                      {percentage(point.rate)}
                    </text>
                  </>
                )}
                <text x={x} y={bottom + 17} textAnchor="middle" className="analytics-chart-label">
                  {label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <div className="analytics-trend-legend" aria-hidden="true">
        <span><i className="analytics-legend-bar" /> Period progress</span>
        <span><i className="analytics-legend-average" /> Previous-period average</span>
      </div>
    </div>
  )
}

export default function Analytics({ onSelectChecklistDate }: { onSelectChecklistDate?: (date: string) => void }) {
  const data = useStore((s) => s.data)
  const today = todayKey(data.settings.homeTimezone)
  const [includeArchived, setIncludeArchived] = useState(true)
  const [period, setPeriod] = useState<AnalyticsPeriod>('week')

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
        completions: hs.reduce((s, h) => s + (rep.perHabit.get(h.id)?.entries.length ?? 0), 0),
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
  const periodSummary = useMemo(
    () => analyticsForPeriod(
      data.habits.filter((habit) => includeArchived || !habit.archived),
      data.completions,
      period,
      today,
      data.settings.homeTimezone,
    ),
    [data.habits, data.completions, data.settings.homeTimezone, includeArchived, period, today],
  )
  const heatDays = useMemo(() => {
    const end = periodRange('week', today).end
    const start = addDays(end, -139)
    return rangeDays(start, end).map((date) => ({
      date,
      count: (data.completions[date] ?? []).length,
      future: date > today,
    }))
  }, [data.completions, today])
  const weeklySummary = useMemo(() => {
    const active = data.habits.filter((habit) => !habit.archived)
    return [0, 1, 2, 3].map((i) => {
      const range = periodRange('week', addDays(today, -7 * i))
      let completions = 0
      let expected = 0
      for (const habit of active) {
        completions += countInRange(habit, data.completions, range)
        expected += effectiveTarget(habit, range)
      }
      return { range, completions, expected }
    })
  }, [data.habits, data.completions, today])

  const periodLabel = period === 'week'
    ? `Week of ${shortDate(periodSummary.range.start)} – ${shortDate(periodSummary.range.end)}, ${periodSummary.range.end.slice(0, 4)}`
    : parseKey(periodSummary.range.start).toLocaleDateString('en-CA', {
      month: 'long',
      year: 'numeric',
      timeZone: 'UTC',
    })
  const historyLabel = period === 'week' ? 'previous 8 weeks' : 'previous 6 months'
  const differenceLabel = periodSummary.difference === null
    ? '—'
    : `${periodSummary.difference > 0 ? '+' : ''}${Math.round(periodSummary.difference * 100)} pp`

  return (
    <div>
      <section className="panel analytics-period-panel">
        <div className="analytics-period-heading">
          <div>
            <h2>Period activity</h2>
            <p className="muted small">{periodLabel} · progress compared at the same point in recent periods</p>
          </div>
          <div className="analytics-period-switch" role="group" aria-label="Analytics period">
            <button className={period === 'week' ? 'btn' : 'btn secondary'} aria-pressed={period === 'week'} onClick={() => setPeriod('week')}>Week</button>
            <button className={period === 'month' ? 'btn' : 'btn secondary'} aria-pressed={period === 'month'} onClick={() => setPeriod('month')}>Month</button>
          </div>
        </div>

        <div className="analytics-summary">
          <div className="analytics-stat">
            <span>Completions</span>
            <strong>{periodSummary.completed}</strong>
            <small>of {formatGoal(periodSummary.goal)} expected</small>
          </div>
          <div className="analytics-stat">
            <span>Current progress</span>
            <strong>{percentage(periodSummary.currentRate)}</strong>
            <small>of the full-period goal</small>
          </div>
          <div className="analytics-stat">
            <span>Average at this point</span>
            <strong>{percentage(periodSummary.averageRate)}</strong>
            <small>{historyLabel}</small>
          </div>
          <div className="analytics-stat">
            <span>Forecast</span>
            <strong>{percentage(periodSummary.forecastRate)}</strong>
            <small>projected goal attainment</small>
          </div>
        </div>

        <p className="analytics-comparison small">
          Current vs average: <strong>{differenceLabel}</strong>
          <span className="muted"> · Forecast uses completions and expected opportunities so far, capped at the goal.</span>
        </p>

        <PeriodTrendChart
          trend={periodSummary.trend}
          period={period}
          averageRate={periodSummary.averageRate}
        />

        {periodSummary.rows.length === 0 ? (
          <p className="muted">No habit goals or completions to report for this period.</p>
        ) : (
          <div className="table-scroll">
            <table className="data analytics-period-table">
              <thead>
                <tr>
                  <th>Habit</th>
                  <th>Done</th>
                  <th>Goal</th>
                  <th>Current</th>
                  <th>Average</th>
                  <th>Forecast</th>
                  <th>Completed on</th>
                </tr>
              </thead>
              <tbody>
                {periodSummary.rows.map((row) => (
                  <tr key={row.habit.id}>
                    <td>{row.habit.name}{row.habit.archived ? ' (archived)' : ''}</td>
                    <td>{row.completed}</td>
                    <td>{formatGoal(row.goal)}</td>
                    <td>{percentage(row.progressRate)}</td>
                    <td>{percentage(row.averageRate)}</td>
                    <td>{percentage(row.forecastRate)}</td>
                    <td>
                      {row.completedDates.length
                        ? row.completedDates.map(shortDate).join(', ')
                        : <span className="muted">None yet</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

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
        <h2>All-time habit performance</h2>
        {rows.length === 0 ? <p className="muted">No habits yet.</p> : (
          <div className="table-scroll">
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
          </div>
        )}
      </section>

      <section className="panel">
        <h2>Categories</h2>
        <div className="row" style={{ alignItems: 'flex-start' }}>
          <Radar values={radarValues} labels={radarLabels} />
          <div className="table-scroll" style={{ flex: 1, minWidth: 260 }}>
            <table className="data">
              <thead><tr><th>Category</th><th>Habits</th><th>Completions</th><th>XP</th><th>Level</th></tr></thead>
              <tbody>
                {catRows.map(({ category, habits, completions, xp }) => (
                  <tr key={category.id}>
                    <td><span style={{ color: `color-mix(in srgb, ${category.color} 48%, var(--muted))` }}>{category.icon}</span> {category.name}</td>
                    <td>{habits}</td><td>{completions}</td><td>{xp}</td><td>{levelFromXp(xp).level}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
        <p className="muted small">Radar values are normalized to the highest-XP category (= 100); raw XP is in the table.</p>
      </section>

      <section className="panel checklist-insights analytics-history-panel">
        <h2>Completion heatmap — last 20 weeks</h2>
        <div className="heatmap" role="group" aria-label="Completion heatmap for the last 20 weeks">
          {heatDays.map((day) => (
            <button
              key={day.date}
              type="button"
              title={`${day.date}: ${day.count} completions`}
              aria-label={`${day.date}: ${day.count} completions${day.future ? ', future date' : ', open in Field Log'}`}
              disabled={day.future}
              className={'heat ' + (day.future ? '' : day.count === 0 ? '' : day.count === 1 ? 'l1' : day.count === 2 ? 'l2' : day.count === 3 ? 'l3' : 'l4')}
              onClick={() => onSelectChecklistDate?.(day.date)}
            />
          ))}
        </div>
        <p className="muted small">Select a day to open it in Field Log. Intensity shows that day’s completions.</p>
      </section>

      <section className="panel checklist-insights checklist-weekly analytics-history-panel">
        <h2>Weekly summary</h2>
        <div className="table-scroll">
          <table className="data">
            <thead><tr><th>Week of</th><th>Completions</th><th>Expected (targets)</th></tr></thead>
            <tbody>
              {weeklySummary.map((week, i) => (
                <tr key={week.range.start}>
                  <td>{week.range.start}{i === 0 ? ' (this week, in progress)' : ''}</td>
                  <td>{week.completions}</td>
                  <td>{week.expected}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  )
}
