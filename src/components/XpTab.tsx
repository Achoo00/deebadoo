import { useMemo } from 'react'
import { useStore } from '../lib/store'
import { levelFromXp } from '../lib/engine'
import { replayFor } from '../lib/store'

export default function XpTab() {
  const data = useStore((s) => s.data)
  const rep = useMemo(() => replayFor(data), [data])
  const overall = levelFromXp(rep.overall)

  const catRows = [
    ...data.categories.map((c) => ({ id: c.id, name: c.name, icon: c.icon, color: c.color, xp: rep.perCategory.get(c.id) ?? 0 })),
    ...(rep.perCategory.get('uncategorized')
      ? [{ id: 'uncategorized', name: 'Uncategorized', icon: '•', color: '#9a94c7', xp: rep.perCategory.get('uncategorized') ?? 0 }]
      : []),
  ].sort((a, b) => b.xp - a.xp)

  const habitRows = data.habits
    .map((h) => ({ habit: h, xp: rep.perHabit.get(h.id)?.total ?? 0, entries: rep.perHabit.get(h.id)?.entries ?? [] }))
    .sort((a, b) => b.xp - a.xp)

  return (
    <div>
      <section className="panel">
        <h2>Overall — Level {overall.level}</h2>
        <p><strong style={{ fontSize: 24, color: 'var(--neon)' }}>{rep.overall} XP</strong>
          <span className="muted"> · {overall.intoLevel} / {overall.costOfNext} XP toward level {overall.level + 1}</span></p>
        <div className="progress"><div style={{ width: `${Math.round(overall.progress * 100)}%` }} /></div>
      </section>

      <section className="panel">
        <h2>Category levels</h2>
        {catRows.map((c) => {
          const li = levelFromXp(c.xp)
          return (
            <div key={c.id} style={{ marginBottom: 14 }}>
              <div className="row">
                <span style={{ color: `color-mix(in srgb, ${c.color} 48%, var(--muted))` }}>{c.icon} <strong>{c.name}</strong></span>
                <span className="muted small">Level {li.level} · {c.xp} XP · {li.intoLevel}/{li.costOfNext} to next</span>
              </div>
              <div className="progress"><div style={{ width: `${Math.round(li.progress * 100)}%` }} /></div>
            </div>
          )
        })}
      </section>

      <section className="panel">
        <h2>XP by habit</h2>
        {habitRows.length === 0 ? <p className="muted">No habits yet.</p> : (
          <div className="table-scroll">
            <table className="data">
              <thead><tr><th>Habit</th><th>Completions</th><th>Total XP</th><th>Primary category</th></tr></thead>
              <tbody>
                {habitRows.map(({ habit, xp, entries }) => (
                  <tr key={habit.id}>
                    <td>{habit.name}</td>
                    <td>{entries.length}</td>
                    <td>{xp}</td>
                    <td>{data.categories.find((c) => c.id === habit.primaryCategoryId)?.name ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="panel">
        <h2>How XP works</h2>
        <p className="small">
          Each completion earns <span className="kbd">round(10 × scaled difficulty × (1 + streak bonus + consistency bonus) × offset factor)</span>.
        </p>
        <ul className="small">
          <li><b>Scaled difficulty</b> = difficulty × (1 + days since your previous completion ÷ 10), with the gap capped at 20 days — a small comeback bonus, never a jackpot for disappearing. Your first-ever completion gets no gap bonus.</li>
          <li><b>Streak bonus</b> = +10% per unit of your current streak (in the habit's own period), capped at +200%.</li>
          <li><b>Consistency bonus</b> = +150% × your consistency score over the trailing 28 days, capped at +150%.</li>
          <li><b>Offset factor</b> = ×0.5 if the habit has scheduled days and you completed it on a different day. It still counts toward your weekly/monthly total.</li>
          <li><b>Levels</b>: advancing from level L costs round(100 × 1.5^(L−1)) XP. XP goes to the habit's primary category and is always recalculated from your full history — editing or deleting past completions changes XP.</li>
        </ul>
      </section>
    </div>
  )
}
