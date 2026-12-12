import { useState } from 'react'
import { useStore } from '../lib/store'

const ICONS = ['❤', '▦', '⚡', '🧠', '🎨', '💬', '⭐', '🔥', '📚', '🏃', '🧘', '💰', '🎵', '✈', '🍎']

/** Category name editing: local draft, committed on blur/Enter only if valid
 *  (non-empty, ≤40 chars, not a duplicate). Invalid drafts revert — previously
 *  every keystroke was written straight to the store with no validation, so a
 *  category could be renamed to "" or to a duplicate mid-typing. */
function CategoryNameInput({
  value,
  taken,
  onCommit,
}: {
  value: string
  taken: (name: string) => boolean
  onCommit: (name: string) => void
}) {
  const [draft, setDraft] = useState(value)
  const [invalid, setInvalid] = useState(false)
  function commit() {
    const n = draft.trim()
    if (!n || n.length > 40 || (n !== value && taken(n))) {
      setDraft(value)
      setInvalid(true)
      return
    }
    setInvalid(false)
    if (n !== value) onCommit(n)
    setDraft(n)
  }
  return (
    <input
      value={draft}
      onChange={(e) => { setDraft(e.target.value); setInvalid(false) }}
      onBlur={commit}
      onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur() }}
      style={{ background: 'transparent', border: invalid ? '1px solid var(--danger)' : 'none', color: 'inherit', width: 140 }}
      aria-label="Category name"
      title={invalid ? 'Name must be 1–40 characters and not a duplicate' : 'Edit name, Enter to save'}
    />
  )
}

export default function CategoriesTab() {
  const data = useStore((s) => s.data)
  const addCategory = useStore((s) => s.addCategory)
  const updateCategory = useStore((s) => s.updateCategory)
  const deleteCategory = useStore((s) => s.deleteCategory)
  const addTag = useStore((s) => s.addTag)
  const deleteTag = useStore((s) => s.deleteTag)

  const [name, setName] = useState('')
  const [color, setColor] = useState('#22ffaa')
  const [icon, setIcon] = useState('⭐')
  const [desc, setDesc] = useState('')
  const [tagName, setTagName] = useState('')
  const [tagColor, setTagColor] = useState('#33ccff')
  const [error, setError] = useState('')

  function createCategory() {
    const n = name.trim()
    if (!n) return setError('Category name is required.')
    if (data.categories.some((c) => c.name.toLowerCase() === n.toLowerCase()))
      return setError('A category with this name already exists.')
    addCategory(n, color, icon, desc.trim() || undefined)
    setName(''); setDesc(''); setError('')
  }

  function createTag() {
    const n = tagName.trim()
    if (!n) return setError('Tag name is required.')
    if (data.tags.some((t) => t.name.toLowerCase() === n.toLowerCase()))
      return setError('A tag with this name already exists.')
    addTag(n, tagColor)
    setTagName(''); setError('')
  }

  return (
    <div>
      <section className="panel category-register">
        <div className="section-title"><div><p className="eyebrow">Organization</p><h2>Categories</h2></div><span>{data.categories.length} entries</span></div>
        {error && <p className="error">{error}</p>}
        <div className="table-scroll">
          <table className="data category-table">
            <thead><tr><th></th><th>Name</th><th>Color</th><th>Description</th><th>Habits</th><th></th></tr></thead>
            <tbody>
              {data.categories.map((c) => {
                const used = data.habits.filter((h) => h.categoryIds.includes(c.id)).length
                const primary = data.habits.filter((h) => h.primaryCategoryId === c.id).length
                return (
                  <tr key={c.id}>
                    <td style={{ color: `color-mix(in srgb, ${c.color} 48%, #a0afd0)`, fontSize: 18 }}>{c.icon}</td>
                    <td>
                      <CategoryNameInput
                        key={`${c.id}:${c.name}`}
                        value={c.name}
                        taken={(n) => data.categories.some((x) => x.id !== c.id && x.name.toLowerCase() === n.toLowerCase())}
                        onCommit={(n) => updateCategory(c.id, { name: n })}
                      />
                    </td>
                    <td><input type="color" value={c.color} onChange={(e) => updateCategory(c.id, { color: e.target.value })} aria-label="Category color" /></td>
                    <td className="muted">{c.description ?? ''}</td>
                    <td>{used}{primary ? ` (${primary} primary)` : ''}</td>
                    <td>
                      <button
                        className="btn danger"
                        onClick={() => {
                          if (window.confirm(`Delete category "${c.name}"? It will be removed from ${used} habit(s)${primary ? ` and ${primary} habit(s) will lose their primary category (XP becomes uncategorized)` : ''}.`))
                            deleteCategory(c.id)
                        }}
                      >Delete</button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>

        <h3>New category</h3>
        <div className="grid2">
          <label className="field"><span>Name</span><input value={name} onChange={(e) => setName(e.target.value)} /></label>
          <label className="field"><span>Description (optional)</span><input value={desc} onChange={(e) => setDesc(e.target.value)} /></label>
        </div>
        <div className="row">
          <label>Icon{' '}
            <select value={icon} onChange={(e) => setIcon(e.target.value)}>
              {ICONS.map((i) => <option key={i} value={i}>{i}</option>)}
            </select>
          </label>
          <label>Color <input type="color" value={color} onChange={(e) => setColor(e.target.value)} /></label>
          <button className="btn" onClick={createCategory}>Add category</button>
        </div>
      </section>

      <section className="panel tag-register">
        <div className="section-title"><div><p className="eyebrow">Quick labels</p><h2>Tags</h2></div><span>{data.tags.length} entries</span></div>
        {data.tags.length === 0 && <p className="muted">No tags yet.</p>}
        <div className="checkrow" style={{ marginBottom: 14 }}>
          {data.tags.map((t) => {
            const used = data.habits.filter((h) => h.tagIds.includes(t.id)).length
            return (
              <label key={t.id} style={{ borderColor: t.color }}>
                <span style={{ color: t.color }}>●</span> {t.name} ({used})
                <button
                  className="btn danger"
                  style={{ padding: '2px 8px' }}
                  onClick={(e) => {
                    e.preventDefault()
                    if (window.confirm(`Delete tag "${t.name}"? It will be removed from ${used} habit(s).`)) deleteTag(t.id)
                  }}
                >×</button>
              </label>
            )
          })}
        </div>
        <div className="row">
          <input placeholder="New tag name" value={tagName} onChange={(e) => setTagName(e.target.value)}
            style={{ background: 'rgba(0,0,0,0.35)', color: 'var(--text)', border: '1px solid var(--border)', borderRadius: 10, padding: '9px 11px' }} />
          <label>Color <input type="color" value={tagColor} onChange={(e) => setTagColor(e.target.value)} /></label>
          <button className="btn secondary" onClick={createTag}>Add tag</button>
        </div>
      </section>
    </div>
  )
}
