import { useState } from 'react'
import { useGroceryStore } from '../store'

export default function GroceryHistory() {
  const data = useGroceryStore((state) => state.data)
  const deleteReceipt = useGroceryStore((state) => state.deleteReceipt)
  const [deleting, setDeleting] = useState<string | null>(null)
  const [forgetAliases, setForgetAliases] = useState(false)

  return (
    <div className="grocery-page">
      <div className="grocery-page-heading"><div><p className="grocery-eyebrow">PAST ACTIVITY</p><h1>History</h1></div></div>
      <p className="grocery-intro">Processed receipts and Gone lots stay here for reference. History is read-only except that a receipt can be deleted if it was processed in error.</p>
      <section className="grocery-panel">
        <h2>Receipts <span className="grocery-count">{data.receipts.length}</span></h2>
        {data.receipts.length === 0 ? <p className="grocery-muted">No receipts have been processed.</p> : data.receipts.slice().sort((a, b) => b.purchaseDate.localeCompare(a.purchaseDate)).map((receipt) => (
          <article className="grocery-history-receipt" key={receipt.id}>
            <div className="grocery-library-item-heading"><div><h3>{receipt.store} · {receipt.purchaseDate}</h3><span>Processed {new Date(receipt.processedAt).toLocaleString()}</span></div><button className="grocery-text-button danger-text" onClick={() => { setDeleting(receipt.id); setForgetAliases(false) }}>Delete receipt…</button></div>
            <p className="grocery-history-raw">{receipt.rawText}</p>
            <ul className="grocery-history-outcomes">{receipt.lines.map((line) => {
              const item = line.itemId ? data.items.find((entry) => entry.id === line.itemId) : undefined
              const label = line.outcome === 'assigned' ? 'Assigned' : line.outcome === 'created' ? 'Created' : line.outcome === 'ignored' ? 'Ignored' : 'Skipped'
              return <li key={line.id}><span>{line.rawText}</span><small>{label}{item ? ` · ${item.name}` : ''}</small></li>
            })}</ul>
            {deleting === receipt.id && (
              <div className="grocery-delete-confirm" role="group" aria-label="Confirm receipt deletion">
                <p>This deletes this receipt and all inventory lots it created. This cannot be undone.</p>
                <label className="grocery-checkbox"><input type="checkbox" checked={forgetAliases} onChange={(event) => setForgetAliases(event.target.checked)} /> Also forget aliases and ignore rules learned from this receipt</label>
                <div className="grocery-actions">
                  <button className="grocery-button danger" onClick={() => { deleteReceipt(receipt.id, forgetAliases); setDeleting(null) }}>Delete receipt</button>
                  <button className="grocery-button secondary" onClick={() => setDeleting(null)}>Cancel</button>
                </div>
              </div>
            )}
          </article>
        ))}
      </section>
      <section className="grocery-panel">
        <h2>Gone lots</h2>
        {data.lots.filter((lot) => lot.status === 'gone').length === 0 ? <p className="grocery-muted">No Gone lots.</p> : data.lots.filter((lot) => lot.status === 'gone').slice().sort((a, b) => b.purchaseDate.localeCompare(a.purchaseDate)).map((lot) => {
          const item = data.items.find((entry) => entry.id === lot.itemId)
          return <div className="grocery-managed-line" key={lot.id}><div><strong>{item?.name ?? 'Unknown item'}</strong><span>Gone · bought {lot.purchaseDate}{lot.store ? ` · ${lot.store}` : ''}</span></div></div>
        })}
      </section>
    </div>
  )
}
