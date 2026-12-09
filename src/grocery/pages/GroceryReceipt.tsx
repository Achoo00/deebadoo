import { useMemo, useState, type FormEvent } from 'react'
import { GROCERY_CATEGORIES } from '../types'
import type { GroceryItem, GroceryReceiptLine, NewGroceryItem, ReceiptOutcome } from '../types'
import { localDateKey, normalizeReceiptText, receiptLinesFromText, suggestedItemDefaults } from '../model'
import { useGroceryStore } from '../store'

type DraftLine = Omit<GroceryReceiptLine, 'outcome'> & { outcome: ReceiptOutcome | ''; newItem?: NewGroceryItem }

export default function GroceryReceipt() {
  const data = useGroceryStore((state) => state.data)
  const addReceipt = useGroceryStore((state) => state.addReceipt)
  const [store, setStore] = useState('')
  const [purchaseDate, setPurchaseDate] = useState(localDateKey())
  const [rawText, setRawText] = useState('')
  const [lines, setLines] = useState<DraftLine[] | null>(null)
  const [error, setError] = useState('')
  const [complete, setComplete] = useState(false)

  const stores = useMemo(() => [...new Set([
    ...data.receipts.map((receipt) => receipt.store),
    ...data.aliases.map((alias) => alias.store),
    ...data.ignoreRules.map((rule) => rule.store),
  ])].sort(), [data])

  function startReview(event: FormEvent) {
    event.preventDefault()
    setError('')
    const rawLines = receiptLinesFromText(rawText)
    if (!rawLines.length) {
      setError('No usable lines found. Paste receipt text, or add a purchase from Inventory.')
      return
    }
    if (rawText.length > 100_000 || rawLines.length > 2000 || rawLines.some((line) => line.length > 1000)) {
      setError('Receipt text is too long to review. Shorten it or split it into smaller receipts.')
      return
    }
    const storeName = store.trim() || 'Unknown store'
    const nextLines = rawLines.map((raw, index): DraftLine => {
      const key = normalizeReceiptText(raw)
      const alias = data.aliases.find((entry) => entry.store.toLocaleLowerCase() === storeName.toLocaleLowerCase()
        && entry.normalizedText === key)
      if (alias) return { id: `draft-${index}`, rawText: raw, outcome: 'assigned', itemId: alias.itemId }
      const ignored = data.ignoreRules.some((entry) => entry.store.toLocaleLowerCase() === storeName.toLocaleLowerCase()
        && entry.normalizedText === key)
      return { id: `draft-${index}`, rawText: raw, outcome: ignored ? 'ignored' : '', itemId: null }
    })
    setLines(nextLines)
  }

  function updateLine(id: string, patch: Partial<DraftLine>) {
    setLines((current) => current?.map((line) => line.id === id ? { ...line, ...patch } : line) ?? null)
  }

  function confirmReceipt() {
    setError('')
    if (!lines || lines.some((line) => !line.outcome
      || (line.outcome === 'assigned' && !data.items.some((item) => item.id === line.itemId))
      || (line.outcome === 'created' && !line.newItem?.name.trim()))) {
      setError('Resolve every line before saving. Choose an item, create one, ignore it, or skip it for this receipt.')
      return
    }
    try {
      const resolved = lines.filter((line): line is DraftLine & { outcome: ReceiptOutcome } => Boolean(line.outcome))
      addReceipt({ store, purchaseDate, rawText, lines: resolved })
      setComplete(true)
      setLines(null)
      setRawText('')
      setStore('')
      setPurchaseDate(localDateKey())
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : 'The receipt could not be saved.')
    }
  }

  return (
    <div className="grocery-page">
      <div className="grocery-page-heading"><div><p className="grocery-eyebrow">LEARN EACH STORE ONCE</p><h1>Receipt intake</h1></div></div>
      <p className="grocery-intro">Paste or type receipt text to start. Every line is reviewed before anything is saved. Receipt photos are not stored; OCR is not enabled in this prototype.</p>
      {complete && <p className="grocery-success" role="status">Receipt saved. Known lines at this store will be matched next time.</p>}

      {!lines ? (
        <form className="grocery-panel grocery-form-grid" onSubmit={startReview}>
          <label className="grocery-field"><span>Store</span><input list="grocery-stores" value={store} onChange={(event) => setStore(event.target.value)} placeholder="Choose or enter a store" /><datalist id="grocery-stores">{stores.map((name) => <option key={name} value={name} />)}</datalist></label>
          <label className="grocery-field"><span>Purchase date</span><input required type="date" value={purchaseDate} onChange={(event) => setPurchaseDate(event.target.value)} /></label>
          <label className="grocery-field grocery-field-full"><span>Receipt lines</span><textarea rows={9} value={rawText} onChange={(event) => setRawText(event.target.value)} placeholder={'MILK 2% 4L\nBANANAS\nLOYALTY DISCOUNT'} /></label>
          {error && <p className="grocery-error" role="alert">{error}</p>}
          <div className="grocery-actions"><button className="grocery-button" type="submit">Review receipt</button></div>
        </form>
      ) : (
        <section className="grocery-panel">
          <div className="grocery-review-heading"><div><h2>Review {lines.length} {lines.length === 1 ? 'line' : 'lines'}</h2><p>{store.trim() || 'Unknown store'} · purchase date {purchaseDate}</p></div><button className="grocery-button secondary" onClick={() => { setLines(null); setError('') }}>Back to receipt</button></div>
          {lines.map((line) => <ReceiptLine key={line.id} line={line} items={data.items} locations={data.settings.locations} onChange={(patch) => updateLine(line.id, patch)} />)}
          {error && <p className="grocery-error" role="alert">{error}</p>}
          <div className="grocery-actions">
            <button className="grocery-button" onClick={confirmReceipt}>Confirm and save receipt</button>
            <button className="grocery-button secondary" onClick={() => { setLines(null); setError('') }}>Cancel review</button>
          </div>
        </section>
      )}
    </div>
  )
}

function ReceiptLine({
  line,
  items,
  locations,
  onChange,
}: {
  line: DraftLine
  items: GroceryItem[]
  locations: string[]
  onChange: (patch: Partial<DraftLine>) => void
}) {
  const currentItem = items.find((item) => item.id === line.itemId)
  return (
    <article className="grocery-receipt-line">
      <div className="grocery-receipt-raw"><strong>Receipt text</strong><span>{line.rawText}</span>{currentItem && <small>Matched item: {currentItem.name}</small>}</div>
      <label className="grocery-field"><span>Outcome</span>
        <select value={line.outcome} onChange={(event) => {
          const outcome = event.target.value as ReceiptOutcome | ''
          if (outcome === 'created') onChange({ outcome, itemId: null, newItem: { name: line.rawText, ...suggestedItemDefaults(line.rawText) } })
          else if (outcome === 'assigned') onChange({ outcome, itemId: items[0]?.id ?? null, newItem: undefined })
          else onChange({ outcome, itemId: null, newItem: undefined })
        }}>
          <option value="">Choose an outcome</option>
          <option value="assigned">Assign to an item</option>
          <option value="created">Create a new item</option>
          <option value="ignored">Ignore and learn this store line</option>
          <option value="skipped">Skip for this receipt only</option>
        </select>
      </label>
      {line.outcome === 'assigned' && (
        <label className="grocery-field"><span>Item</span><select value={line.itemId ?? ''} onChange={(event) => onChange({ itemId: event.target.value })}><option value="">Choose an item</option>{items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
      )}
      {line.outcome === 'created' && line.newItem && (
        <NewItemFields value={line.newItem} locations={locations} onChange={(newItem) => onChange({ newItem })} />
      )}
      {line.outcome === 'skipped' && <p className="grocery-muted small">Skipped for this receipt only. No alias or ignore rule will be learned.</p>}
    </article>
  )
}

export function NewItemFields({ value, locations, onChange }: {
  value: NewGroceryItem
  locations: string[]
  onChange: (value: NewGroceryItem) => void
}) {
  const set = (patch: Partial<NewGroceryItem>) => onChange({ ...value, ...patch })
  return (
    <div className="grocery-new-item-fields">
      <label className="grocery-field"><span>Item name</span><input required value={value.name} onChange={(event) => set({ name: event.target.value })} /></label>
      <div className="grocery-two-columns">
        <label className="grocery-field"><span>Category</span><select value={value.category} onChange={(event) => set({ category: event.target.value })}>{GROCERY_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label>
        <label className="grocery-field"><span>Storage location</span><select value={value.location} onChange={(event) => set({ location: event.target.value })}>{locations.map((location) => <option key={location}>{location}</option>)}</select></label>
      </div>
      <label className="grocery-field"><span>Check-by days after purchase (blank = no check-by)</span><input type="number" min="0" max="3650" value={value.lowBallDays ?? ''} onChange={(event) => set({ lowBallDays: event.target.value === '' ? null : Number(event.target.value) })} /></label>
      <label className="grocery-field"><span>Buy note (optional)</span><input value={value.buyNote ?? ''} onChange={(event) => set({ buyNote: event.target.value })} /></label>
      <label className="grocery-field"><span>Check note (optional)</span><input value={value.checkNote ?? ''} onChange={(event) => set({ checkNote: event.target.value })} /></label>
      <label className="grocery-field"><span>Store section (optional)</span><input value={value.storeSection ?? ''} onChange={(event) => set({ storeSection: event.target.value })} /></label>
    </div>
  )
}
