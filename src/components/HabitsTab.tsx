import { useMemo, useState } from 'react'
import { useStore } from '../lib/store'
import HabitForm from './HabitForm'
import type { Habit } from '../lib/types'
import { completionClawbacksForRemoval, replayFor } from '../lib/store'

export default function HabitsTab() {
  const data = useStore((s) => s.data)
  const deleteHabit = useStore((s) => s.deleteHabit)
  const toggleArchive = useStore((s) => s.toggleArchive)
  const [creating, setCreating] = useState(false)
  const [editing, setEditing] = useState<Habit | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<Habit | null>(null)
  const rep = useMemo(() => replayFor(data), [data])
  const pendingDeleteClawback = confirmDelete
    ? completionClawbacksForRemoval(
        data,
        Object.entries(data.completions)
          .filter(([, ids]) => ids.includes(confirmDelete.id))
          .map(([date]) => `completion:${confirmDelete.id}:${date}`),
      ).reduce((total, transaction) => total - transaction.amount, 0)
    : 0

  return (
    <div className="habit-management-page">
      <section className="panel habit-management-intro">
        <div className="row">
          <div><p className="eyebrow">Practice list</p><h2 style={{ margin: 0 }}>Habits</h2></div>
          <div className="spacer" />
          <button className={creating || editing ? 'btn secondary' : 'btn'} onClick={() => { setCreating(!creating); setEditing(null) }}>+ New habit</button>
        </div>
        {creating && <div style={{ marginTop: 14 }}><HabitForm onDone={() => setCreating(false)} /></div>}
        {editing && (
          <div style={{ marginTop: 14 }}>
            <h3>Editing: {editing.name}</h3>
            <HabitForm initial={editing} onDone={() => setEditing(null)} />
          </div>
        )}
      </section>

      {data.habits.length === 0 && !creating && (
        <section className="panel"><p className="muted">No habits yet. Create your first one above.</p></section>
      )}

      {data.habits.map((h) => {
        const xp = rep.perHabit.get(h.id)?.total ?? 0
        const completions = rep.perHabit.get(h.id)?.entries.length ?? 0
        const cats = data.categories.filter((c) => h.categoryIds.includes(c.id))
        return (
          <section className={'panel managed-habit' + (h.archived ? ' is-archived' : '')} key={h.id}>
            <div className="managed-habit-heading">
              <div className="managed-habit-title"><strong>{h.name}</strong>{h.archived && <span>Archived</span>}</div>
              <div className="managed-habit-actions">
              <button className="btn managed-habit-edit" onClick={() => { setEditing(h); setCreating(false) }}>Edit</button>
              <button className="btn secondary" onClick={() => toggleArchive(h.id)}>{h.archived ? 'Unarchive' : 'Archive'}</button>
              <button className="btn ghost-danger" onClick={() => setConfirmDelete(h)}>Delete</button>
              </div>
            </div>
            <div className="managed-habit-facts">
              <span>{h.frequency.target}× per {h.frequency.period}</span>
              {h.scheduledDays && <span>{h.scheduledDays.join(' · ')}</span>}
              <span>Difficulty {h.difficulty}</span>
              <span>{completions} {completions === 1 ? 'check-in' : 'check-ins'}</span>
              <strong>{xp} XP</strong>
            </div>
            <p className="muted small" style={{ marginBottom: 0 }}>
              {cats.length ? cats.map((c) => `${c.icon} ${c.name}${c.id === h.primaryCategoryId ? ' (primary)' : ''}`).join(' · ') : 'No categories'}
              {h.tagIds.length ? ' · Tags: ' + h.tagIds.map((id) => data.tags.find((t) => t.id === id)?.name).filter(Boolean).join(', ') : ''}
              {h.estimatedTimeMinutes ? ` · ~${h.estimatedTimeMinutes} min` : ''}
            </p>
          </section>
        )
      })}

      {confirmDelete && (
        <div className="modal-back" role="dialog" aria-modal="true">
          <div className="modal">
            <h2>Delete “{confirmDelete.name}”?</h2>
            <p>
              This permanently removes the habit, its configuration, and{' '}
              <strong>{rep.perHabit.get(confirmDelete.id)?.entries.length ?? 0} {(rep.perHabit.get(confirmDelete.id)?.entries.length ?? 0) === 1 ? 'completion' : 'completions'}</strong>,
              losing <strong>{rep.perHabit.get(confirmDelete.id)?.total ?? 0} XP</strong> on recompute.
              {pendingDeleteClawback > 0 && (
                <> Deleting these rewarded check-ins will claw back <strong>{pendingDeleteClawback} Duel Points</strong>; your balance may go below zero.</>
              )}
              Archiving keeps everything and just hides it.
            </p>
            <div className="row">
              <button className="btn danger" onClick={() => { deleteHabit(confirmDelete.id); setConfirmDelete(null) }}>Delete permanently</button>
              <button className="btn secondary" onClick={() => setConfirmDelete(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
