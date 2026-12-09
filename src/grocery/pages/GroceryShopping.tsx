import { useMemo, useState, type FormEvent } from 'react'
import { useGroceryStore } from '../store'

export default function GroceryShopping() {
  const data = useGroceryStore((state) => state.data)
  const addShoppingEntry = useGroceryStore((state) => state.addShoppingEntry)
  const removeShoppingEntry = useGroceryStore((state) => state.removeShoppingEntry)
  const hideAutomaticEntry = useGroceryStore((state) => state.hideAutomaticEntry)
  const setShoppingChecked = useGroceryStore((state) => state.setShoppingChecked)
  const [text, setText] = useState('')
  const [itemId, setItemId] = useState('')
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const rows = useMemo(() => {
    const result: Array<{
      key: string
      itemId: string | null
      entryId: string | null
      name: string
      buyNote: string
      checked: boolean
      auto: boolean
    }> = []
    const usedManual = new Set<string>()
    for (const automatic of data.automaticShoppingEntries.filter((entry) => !entry.hidden)) {
      const item = data.items.find((row) => row.id === automatic.itemId)
      if (!item) continue
      const manual = data.manualShoppingEntries.find((entry) => entry.itemId === item.id)
      if (manual) usedManual.add(manual.id)
      result.push({
        key: `auto-${item.id}`,
        itemId: item.id,
        entryId: manual?.id ?? null,
        name: item.name,
        buyNote: item.buyNote,
        checked: automatic.checked || Boolean(manual?.checked),
        auto: true,
      })
    }
    for (const entry of data.manualShoppingEntries) {
      if (usedManual.has(entry.id)) continue
      const item = entry.itemId ? data.items.find((row) => row.id === entry.itemId) : undefined
      result.push({
        key: `manual-${entry.id}`,
        itemId: entry.itemId,
        entryId: entry.id,
        name: item?.name || entry.text,
        buyNote: item?.buyNote ?? '',
        checked: entry.checked,
        auto: false,
      })
    }
    return result.sort((a, b) => Number(a.checked) - Number(b.checked) || a.name.localeCompare(b.name))
  }, [data])

  function add(event: FormEvent) {
    event.preventDefault()
    setError('')
    setNotice('')
    try {
      const result = addShoppingEntry(text, itemId || null)
      setText('')
      setItemId('')
      setNotice(result === 'added' ? 'Added to your shopping list.' : 'That item is already on your shopping list.')
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'Could not add that item.')
    }
  }

  return (
    <div className="grocery-page">
      <div className="grocery-page-heading"><div><p className="grocery-eyebrow">NEXT TRIP</p><h1>Shopping list</h1></div><span className="grocery-count">{rows.length} {rows.length === 1 ? 'item' : 'items'}</span></div>
      <p className="grocery-intro">Low and Gone items appear here automatically. Checking an item off does not change inventory; the next receipt restocks it.</p>
      <form className="grocery-panel grocery-add-row" onSubmit={add}>
        <label className="grocery-field"><span>Choose an item (optional)</span><select value={itemId} onChange={(event) => setItemId(event.target.value)}><option value="">Free-text item</option>{data.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
        {!itemId && <label className="grocery-field grocery-search"><span>Item name</span><input value={text} onChange={(event) => setText(event.target.value)} placeholder="Add something to buy" /> </label>}
        <button className="grocery-button" type="submit">Add item</button>
        {error && <p className="grocery-error" role="alert">{error}</p>}
      </form>
      {notice && <p className="grocery-success" role="status">{notice}</p>}
      {rows.length === 0 ? <section className="grocery-empty"><h2>Your list is clear</h2><p>Items marked Low or Gone will show up here.</p></section> : (
        <ul className="grocery-shopping-list">
          {rows.map((row) => (
            <li key={row.key} className={row.checked ? 'checked' : ''}>
              <label className="grocery-shopping-check">
                <input type="checkbox" checked={row.checked} onChange={(event) => setShoppingChecked(row.itemId, row.entryId, event.target.checked)} />
                <span className="grocery-shopping-name">{row.name}<small>{row.buyNote || 'No buy note'}</small></span>
              </label>
              <div className="grocery-inline-actions">
                {row.auto && row.itemId && <button className="grocery-text-button" onClick={() => hideAutomaticEntry(row.itemId!)}>Hide auto entry</button>}
                {!row.auto && row.entryId && <button className="grocery-text-button danger-text" onClick={() => removeShoppingEntry(row.entryId!)}>Remove</button>}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
