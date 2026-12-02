import { useMemo, useState } from 'react'
import type { DayOfWeek, Habit } from '../lib/types'
import { DAYS, TARGET_CAPS } from '../lib/types'
import { useStore } from '../lib/store'

type Draft = Omit<Habit, 'id' | 'createdAt' | 'archived' | 'inactiveRanges'>

const PRESETS: Array<{ label: string; period: 'day' | 'week' | 'month'; target: number }> = [
  { label: 'Daily', period: 'day', target: 1 },
  { label: 'Weekly', period: 'week', target: 1 },
  { label: '2x/Week', period: 'week', target: 2 },
  { label: '3x/Week', period: 'week', target: 3 },
  { label: '4x/Week', period: 'week', target: 4 },
  { label: 'Monthly', period: 'month', target: 1 },
]

export function emptyDraft(): Draft {
  return {
    name: '',
    categoryIds: [],
    primaryCategoryId: null,
    tagIds: [],
    difficulty: 1,
    estimatedTimeMinutes: undefined,
    frequency: { period: 'day', target: 1 },
    scheduledDays: undefined,
  }
}

export default function HabitForm({
  initial,
  onDone,
}: {
  initial?: Habit
  onDone: () => void
}) {
  const data = useStore((s) => s.data)
  const addHabit = useStore((s) => s.addHabit)
  const updateHabit = useStore((s) => s.updateHabit)
  const [draft, setDraft] = useState<Draft>(
    initial
      ? {
          name: initial.name,
          categoryIds: initial.categoryIds,
          primaryCategoryId: initial.primaryCategoryId,
          tagIds: initial.tagIds,
          difficulty: initial.difficulty,
          estimatedTimeMinutes: initial.estimatedTimeMinutes,
          frequency: initial.frequency,
          scheduledDays: initial.scheduledDays,
        }
      : emptyDraft(),
  )
  const [error, setError] = useState('')

  const cap = TARGET_CAPS[draft.frequency.period]
  const scheduled = draft.scheduledDays ?? []
  const hasSchedule = draft.scheduledDays !== undefined

  const validation = useMemo(() => {
    const name = draft.name.trim()
    if (!name) return 'Name is required.'
    if (name.length > 80) return 'Name must be 80 characters or fewer.'
    const dup = data.habits.find(
      (h) => h.name.toLowerCase() === name.toLowerCase() && h.id !== initial?.id,
    )
    if (dup) return 'A habit with this name already exists.'
    if (draft.difficulty < 1 || draft.difficulty > 5) return 'Difficulty must be 1–5.'
    if (draft.frequency.target < cap.min || draft.frequency.target > cap.max)
      return `Target for ${draft.frequency.period} must be ${cap.min}–${cap.max}.`
    if (hasSchedule) {
      if (scheduled.length === 0) return 'Scheduled days cannot be empty — or turn the schedule off.'
      if (draft.frequency.period === 'week' && scheduled.length !== draft.frequency.target)
        return 'For a weekly habit, the number of scheduled days must equal the target.'
    }
    if (
      draft.estimatedTimeMinutes !== undefined &&
      (draft.estimatedTimeMinutes < 1 || draft.estimatedTimeMinutes > 1440)
    )
      return 'Estimated time must be 1–1440 minutes.'
    if (draft.primaryCategoryId && !draft.categoryIds.includes(draft.primaryCategoryId))
      return 'The primary category must be one of the assigned categories.'
    return ''
  }, [draft, data.habits, initial?.id, cap, hasSchedule, scheduled.length])

  function save() {
    if (validation) {
      setError(validation)
      return
    }
    const clean: Draft = { ...draft, name: draft.name.trim() }
    if (initial) updateHabit(initial.id, clean)
    else addHabit(clean)
    onDone()
  }

  return (
    <div>
      <label className="field">
        <span>Name</span>
        <input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="e.g. Exercise" />
      </label>
      <div className="grid2">
        <label className="field">
          <span>Frequency preset</span>
          <select
            value={PRESETS.findIndex((p) => p.period === draft.frequency.period && p.target === draft.frequency.target)}
            onChange={(e) => {
              const p = PRESETS[Number(e.target.value)]
              if (p) setDraft({ ...draft, frequency: { period: p.period, target: p.target } })
            }}
          >
            {PRESETS.map((p, i) => (
              <option key={p.label} value={i}>{p.label}</option>
            ))}
            <option value={-1}>Custom (below)</option>
          </select>
        </label>
        <div className="field">
          <span>Custom frequency</span>
          <div className="row">
            <select
              value={draft.frequency.period}
              onChange={(e) => {
                const period = e.target.value as Draft['frequency']['period']
                const c = TARGET_CAPS[period]
                setDraft({
                  ...draft,
                  frequency: { period, target: Math.min(Math.max(draft.frequency.target, c.min), c.max) },
                })
              }}
            >
              <option value="day">per day</option>
              <option value="week">per week</option>
              <option value="month">per month</option>
            </select>
            <input
              type="number"
              min={cap.min}
              max={cap.max}
              value={draft.frequency.target}
              onChange={(e) => setDraft({ ...draft, frequency: { ...draft.frequency, target: Number(e.target.value) } })}
              style={{ width: 90 }}
            />
            <span className="muted small">target ({cap.min}–{cap.max})</span>
          </div>
        </div>
      </div>

      <div className="field">
        <span>
          <label>
            <input
              type="checkbox"
              checked={hasSchedule}
              onChange={(e) => setDraft({ ...draft, scheduledDays: e.target.checked ? [] : undefined })}
            />{' '}
            Set specific days (scheduled days earn full XP; offset days earn half — Spec §3.3)
          </label>
        </span>
        {hasSchedule && (
          <div className="checkrow">
            {DAYS.map((d) => (
              <label key={d}>
                <input
                  type="checkbox"
                  checked={scheduled.includes(d)}
                  onChange={(e) => {
                    const next = e.target.checked
                      ? [...scheduled, d as DayOfWeek]
                      : scheduled.filter((x) => x !== d)
                    next.sort((a, b) => DAYS.indexOf(a) - DAYS.indexOf(b))
                    setDraft({ ...draft, scheduledDays: next })
                  }}
                />
                {d}
              </label>
            ))}
          </div>
        )}
      </div>

      <div className="grid2">
        <label className="field">
          <span>Difficulty (1–5, drives XP)</span>
          <input type="number" min={1} max={5} value={draft.difficulty} onChange={(e) => setDraft({ ...draft, difficulty: Number(e.target.value) })} />
        </label>
        <label className="field">
          <span>Estimated time (minutes, optional, display-only)</span>
          <input
            type="number" min={1} max={1440}
            value={draft.estimatedTimeMinutes ?? ''}
            onChange={(e) => setDraft({ ...draft, estimatedTimeMinutes: e.target.value === '' ? undefined : Number(e.target.value) })}
          />
        </label>
      </div>

      <div className="field">
        <span>Categories</span>
        <div className="checkrow">
          {data.categories.map((c) => (
            <label key={c.id}>
              <input
                type="checkbox"
                checked={draft.categoryIds.includes(c.id)}
                onChange={(e) => {
                  const next = e.target.checked
                    ? [...draft.categoryIds, c.id]
                    : draft.categoryIds.filter((x) => x !== c.id)
                  setDraft({
                    ...draft,
                    categoryIds: next,
                    primaryCategoryId: draft.primaryCategoryId && !next.includes(draft.primaryCategoryId) ? null : draft.primaryCategoryId,
                  })
                }}
              />
              {c.icon} {c.name}
            </label>
          ))}
        </div>
      </div>
      <label className="field">
        <span>Primary category (XP attribution)</span>
        <select
          value={draft.primaryCategoryId ?? ''}
          onChange={(e) => setDraft({ ...draft, primaryCategoryId: e.target.value || null })}
        >
          <option value="">None (XP counts toward overall only)</option>
          {data.categories.filter((c) => draft.categoryIds.includes(c.id)).map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>
      </label>
      {data.tags.length > 0 && (
        <div className="field">
          <span>Tags</span>
          <div className="checkrow">
            {data.tags.map((t) => (
              <label key={t.id}>
                <input
                  type="checkbox"
                  checked={draft.tagIds.includes(t.id)}
                  onChange={(e) => setDraft({
                    ...draft,
                    tagIds: e.target.checked ? [...draft.tagIds, t.id] : draft.tagIds.filter((x) => x !== t.id),
                  })}
                />
                {t.name}
              </label>
            ))}
          </div>
        </div>
      )}
      {initial && <p className="muted small">Changes apply to past XP and stats too.</p>}
      {error && <p className="error">{error}</p>}
      <div className="row">
        <button className="btn" onClick={save}>{initial ? 'Save changes' : 'Create habit'}</button>
        <button className="btn secondary" onClick={onDone}>Cancel</button>
      </div>
    </div>
  )
}
