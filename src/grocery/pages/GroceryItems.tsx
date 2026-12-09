import { useMemo, useState } from 'react'
import { NewItemFields } from './GroceryReceipt'
import { suggestedItemDefaults } from '../model'
import { useGroceryStore } from '../store'
import type { NewGroceryItem } from '../types'

export default function GroceryItems() {
  const data = useGroceryStore((state) => state.data)
  const addItem = useGroceryStore((state) => state.addItem)
  const updateItem = useGroceryStore((state) => state.updateItem)
  const updateAlias = useGroceryStore((state) => state.updateAlias)
  const deleteAlias = useGroceryStore((state) => state.deleteAlias)
  const deleteIgnoreRule = useGroceryStore((state) => state.deleteIgnoreRule)
  const [creating, setCreating] = useState(false)
  const [draft, setDraft] = useState<NewGroceryItem>({ name: '', ...suggestedItemDefaults('') })
  const [editing, setEditing] = useState<string | null>(null)
  const [editDraft, setEditDraft] = useState<NewGroceryItem | null>(null)
  const [error, setError] = useState('')
  const aliases = useMemo(() => data.aliases.slice().sort((a, b) => a.store.localeCompare(b.store) || a.rawExample.localeCompare(b.rawExample)), [data.aliases])

  function saveNew() {
    setError('')
    try {
      addItem(draft)
      setDraft({ name: '', ...suggestedItemDefaults('') })
      setCreating(false)
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not create the item.')
    }
  }

  function saveEdit(itemId: string) {
    if (!editDraft) return
    setError('')
    try {
      updateItem(itemId, editDraft)
      setEditing(null)
      setEditDraft(null)
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not save this item.')
    }
  }

  return (
    <div className="grocery-page">
      <div className="grocery-page-heading"><div><p className="grocery-eyebrow">YOUR CATALOG</p><h1>Items & aliases</h1></div><button className="grocery-button" onClick={() => setCreating(!creating)}>{creating ? 'Cancel' : '+ New item'}</button></div>
      <p className="grocery-intro">Items are your own canonical products. Store aliases remember how each item appears on a receipt; changing one affects future receipts only.</p>
      {creating && <section className="grocery-panel"><h2>Create item</h2><NewItemFields value={draft} locations={data.settings.locations} onChange={setDraft} />{error && <p className="grocery-error" role="alert">{error}</p>}<button className="grocery-button" onClick={saveNew}>Save item</button></section>}

      <section className="grocery-panel">
        <h2>Item library <span className="grocery-count">{data.items.length}</span></h2>
        {data.items.length === 0 ? <p className="grocery-muted">No items yet. Create one here or during receipt review.</p> : (
          <div className="grocery-item-library">
            {data.items.map((item) => {
              const isEditing = editing === item.id
              const value: NewGroceryItem = {
                name: item.name, category: item.category, location: item.location, lowBallDays: item.lowBallDays,
                buyNote: item.buyNote, checkNote: item.checkNote, storeSection: item.storeSection,
              }
              return (
                <article className="grocery-library-item" key={item.id}>
                  {isEditing && editDraft ? (
                    <>
                      <NewItemFields value={editDraft} locations={data.settings.locations} onChange={setEditDraft} />
                      {error && <p className="grocery-error" role="alert">{error}</p>}
                      <div className="grocery-actions"><button className="grocery-button small" onClick={() => saveEdit(item.id)}>Save changes</button><button className="grocery-button small secondary" onClick={() => { setEditing(null); setEditDraft(null) }}>Cancel</button></div>
                    </>
                  ) : (
                    <>
                      <div className="grocery-library-item-heading"><div><h3>{item.name}</h3><span>{item.category} · {item.location}{item.lowBallDays === null ? ' · no check-by' : ` · check by +${item.lowBallDays} days`}</span></div><button className="grocery-text-button" onClick={() => { setEditing(item.id); setEditDraft(value); setError('') }}>Edit</button></div>
                      {item.buyNote && <p><strong>Buy:</strong> {item.buyNote}</p>}
                      {item.checkNote && <p><strong>Check:</strong> {item.checkNote}</p>}
                      {item.storeSection && <p><strong>Store section:</strong> {item.storeSection}</p>}
                    </>
                  )}
                </article>
              )
            })}
          </div>
        )}
      </section>

      <section className="grocery-panel">
        <h2>Receipt aliases</h2>
        {aliases.length === 0 ? <p className="grocery-muted">Aliases are learned after you confirm receipt lines.</p> : aliases.map((alias) => (
          <div className="grocery-managed-line" key={alias.id}>
            <div><strong>{alias.rawExample}</strong><span>{alias.store} · normalized as “{alias.normalizedText}”</span></div>
            <label className="grocery-field"><span>Maps to</span><select value={alias.itemId} onChange={(event) => updateAlias(alias.id, { itemId: event.target.value })}>{data.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
            <button className="grocery-text-button danger-text" onClick={() => deleteAlias(alias.id)}>Delete alias</button>
          </div>
        ))}
      </section>

      <section className="grocery-panel">
        <h2>Ignored receipt lines</h2>
        {data.ignoreRules.length === 0 ? <p className="grocery-muted">No ignored lines learned yet.</p> : data.ignoreRules.map((rule) => (
          <div className="grocery-managed-line" key={rule.id}>
            <div><strong>{rule.rawExample}</strong><span>{rule.store} · normalized as “{rule.normalizedText}”</span></div>
            <button className="grocery-text-button danger-text" onClick={() => deleteIgnoreRule(rule.id)}>Delete ignore rule</button>
          </div>
        ))}
      </section>
    </div>
  )
}
