import { useMemo, useState } from 'react'
import { inventoryRows, localDateKey, suggestedItemDefaults } from '../model'
import { useGroceryStore } from '../store'
import { NewItemFields } from './GroceryReceipt'
import type { NewGroceryItem } from '../types'

export default function GroceryInventory() {
  const data = useGroceryStore((state) => state.data)
  const markOldestLot = useGroceryStore((state) => state.markOldestLot)
  const updateLot = useGroceryStore((state) => state.updateLot)
  const [query, setQuery] = useState('')
  const [location, setLocation] = useState('All')
  const [category, setCategory] = useState('All')
  const [flag, setFlag] = useState('All')
  const [sort, setSort] = useState('checkBy')
  const [showAdd, setShowAdd] = useState(false)

  const groups = useMemo(() => {
    const filtered = inventoryRows(data).filter(({ item, flag: rowFlag }) =>
      item.name.toLocaleLowerCase().includes(query.toLocaleLowerCase())
      && (location === 'All' || item.location === location)
      && (category === 'All' || item.category === category)
      && (flag === 'All' || (flag === 'Clear' ? rowFlag === null : rowFlag === flag)),
    )
    filtered.sort((a, b) => {
      if (sort === 'location') return a.item.location.localeCompare(b.item.location) || a.item.name.localeCompare(b.item.name)
      if (sort === 'category') return a.item.category.localeCompare(b.item.category) || a.item.name.localeCompare(b.item.name)
      if (sort === 'purchase') return b.lot.purchaseDate.localeCompare(a.lot.purchaseDate)
      if (sort === 'name') return a.item.name.localeCompare(b.item.name)
      return Number(b.flag === 'overdue') - Number(a.flag === 'overdue')
        || Number(b.flag === 'soon') - Number(a.flag === 'soon')
        || (a.lot.checkByDate ?? '9999-99-99').localeCompare(b.lot.checkByDate ?? '9999-99-99')
        || a.item.name.localeCompare(b.item.name)
    })
    const map = new Map<string, typeof filtered>()
    for (const row of filtered) map.set(row.item.id, [...(map.get(row.item.id) ?? []), row])
    return [...map.values()]
  }, [data, query, location, category, flag, sort])

  return (
    <div className="grocery-page">
      <div className="grocery-page-heading">
        <div><p className="grocery-eyebrow">WHAT'S AT HOME</p><h1>Inventory</h1></div>
        <button className="grocery-button" onClick={() => setShowAdd(!showAdd)}>+ Add a purchase</button>
      </div>
      <p className="grocery-intro">Sorted by check-by date. Check the actual package when an item is due; these are reminders, not expiry dates.</p>

      {showAdd && <AddLotForm onCancel={() => setShowAdd(false)} onSave={() => setShowAdd(false)} />}

      <div className="grocery-filter-row">
        <label className="grocery-field grocery-search"><span>Search inventory</span><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Find an item" /></label>
        <label className="grocery-field"><span>Location</span><select value={location} onChange={(event) => setLocation(event.target.value)}><option>All</option>{data.settings.locations.map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="grocery-field"><span>Category</span><select value={category} onChange={(event) => setCategory(event.target.value)}><option>All</option>{[...new Set(data.items.map((item) => item.category))].sort().map((value) => <option key={value}>{value}</option>)}</select></label>
        <label className="grocery-field"><span>Check flag</span><select value={flag} onChange={(event) => setFlag(event.target.value)}><option>All</option><option value="overdue">Check overdue</option><option value="soon">Check soon</option><option>Clear</option></select></label>
        <label className="grocery-field"><span>Sort by</span><select value={sort} onChange={(event) => setSort(event.target.value)}><option value="checkBy">Check-by date</option><option value="location">Storage location</option><option value="category">Category</option><option value="purchase">Purchase date</option><option value="name">Name</option></select></label>
      </div>

      {groups.length === 0 ? (
        <section className="grocery-empty"><h2>No matching inventory</h2><p>Add a purchase or process a receipt to start tracking items.</p></section>
      ) : groups.map((rows) => {
        const { item } = rows[0]
        const activeLots = data.lots.filter((lot) => lot.itemId === item.id && lot.status !== 'gone')
        return (
          <section className="grocery-item-card" key={item.id}>
            <div className="grocery-item-card-heading">
              <div><h2>{item.name}</h2><p>{item.category} · {item.location}</p></div>
              <div className="grocery-inline-actions">
                <button className="grocery-button small secondary" onClick={() => markOldestLot(item.id, 'low')} disabled={!activeLots.length}>Mark oldest Low</button>
                <button className="grocery-button small danger" onClick={() => markOldestLot(item.id, 'gone')} disabled={!activeLots.length}>Mark oldest Gone</button>
              </div>
            </div>
            {item.checkNote && <p className="grocery-note"><strong>Check note:</strong> {item.checkNote}</p>}
            {rows.map(({ lot, flag: rowFlag }) => (
              <div className="grocery-lot-row" key={lot.id}>
                <div className="grocery-lot-main">
                  <strong>{lot.status === 'low' ? 'Low' : 'Have'} · bought {lot.purchaseDate}</strong>
                  <span>{lot.store || 'Manual purchase'}{lot.quantityText ? ` · ${lot.quantityText}` : ''}{lot.note ? ` · ${lot.note}` : ''}</span>
                </div>
                <div className="grocery-check-date">
                  <span className={rowFlag ? `grocery-flag ${rowFlag}` : 'grocery-flag'}>
                    {rowFlag === 'overdue' ? 'Check overdue' : rowFlag === 'soon' ? 'Check soon' : lot.checkByDate ? `Check by ${lot.checkByDate}` : 'No check-by date'}
                  </span>
                  <label className="grocery-date-edit"><span className="sr-only">Set or edit check-by date for {item.name}</span><input type="date" value={lot.checkByDate ?? ''} onChange={(event) => updateLot(lot.id, { checkByDate: event.target.value || null })} /></label>
                </div>
                <div className="grocery-lot-actions">
                  {lot.status === 'low' && <button className="grocery-button small secondary" onClick={() => updateLot(lot.id, { status: 'have' })}>Mark Have</button>}
                  {rowFlag && item.checkNote && <span className="grocery-check-note">{item.checkNote}</span>}
                </div>
              </div>
            ))}
          </section>
        )
      })}
    </div>
  )
}

function AddLotForm({ onCancel, onSave }: {
  onCancel: () => void
  onSave: () => void
}) {
  const data = useGroceryStore((state) => state.data)
  const addPurchase = useGroceryStore((state) => state.addPurchase)
  const [mode, setMode] = useState<'existing' | 'new'>(data.items.length ? 'existing' : 'new')
  const [itemId, setItemId] = useState(data.items[0]?.id ?? '')
  const [newItem, setNewItem] = useState<NewGroceryItem>({ name: '', ...suggestedItemDefaults('') })
  const [date, setDate] = useState(localDateKey())
  const [store, setStore] = useState('')
  const [error, setError] = useState('')

  return (
    <form className="grocery-panel grocery-form-grid" onSubmit={(event) => {
      event.preventDefault()
      try {
        addPurchase({
          itemId: mode === 'existing' ? itemId : undefined,
          newItem: mode === 'new' ? newItem : undefined,
          lot: { store: store.trim(), purchaseDate: date, note: '', quantityText: '' },
        })
        onSave()
      } catch (issue) {
        setError(issue instanceof Error ? issue.message : 'Could not add that purchase.')
      }
    }}>
      <h2>Add a purchase without a receipt</h2>
      <div className="grocery-actions">
        <button className={`grocery-button small ${mode === 'existing' ? '' : 'secondary'}`} type="button" onClick={() => setMode('existing')} disabled={!data.items.length}>Choose existing item</button>
        <button className={`grocery-button small ${mode === 'new' ? '' : 'secondary'}`} type="button" onClick={() => setMode('new')}>Create item</button>
      </div>
      {mode === 'existing' ? <label className="grocery-field"><span>Item</span><select required value={itemId} onChange={(event) => setItemId(event.target.value)}>{data.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label> : <NewItemFields value={newItem} locations={data.settings.locations} onChange={setNewItem} />}
      <label className="grocery-field"><span>Purchase date</span><input required type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
      <label className="grocery-field"><span>Store (optional)</span><input value={store} onChange={(event) => setStore(event.target.value)} /></label>
      {error && <p className="grocery-error" role="alert">{error}</p>}
      <div className="grocery-actions"><button className="grocery-button" type="submit">Add to inventory</button><button className="grocery-button secondary" type="button" onClick={onCancel}>Cancel</button></div>
    </form>
  )
}
