import { useState, type ReactNode } from 'react'
import type { AppRoute, GroceryPage } from '../lib/routes'
import { useGroceryStore } from './store'
import { downloadRecoveryBackup } from './io'
import GroceryHistory from './pages/GroceryHistory'
import GroceryInventory from './pages/GroceryInventory'
import GroceryItems from './pages/GroceryItems'
import GroceryReceipt from './pages/GroceryReceipt'
import GrocerySettings from './pages/GrocerySettings'
import GroceryShopping from './pages/GroceryShopping'

const PAGES: Array<{ id: GroceryPage; label: string }> = [
  { id: 'inventory', label: 'Inventory' },
  { id: 'shopping', label: 'Shopping list' },
  { id: 'receipt', label: 'Receipt intake' },
  { id: 'items', label: 'Items & aliases' },
  { id: 'history', label: 'History' },
  { id: 'settings', label: 'Settings & backup' },
]

export default function GroceryApp({
  page,
  onNavigate,
}: {
  page: GroceryPage
  onNavigate: (route: AppRoute) => void
}) {
  const recovery = useGroceryStore((state) => state.recovery)
  const saveError = useGroceryStore((state) => state.saveError)
  const reset = useGroceryStore((state) => state.reset)
  const [recoveryError, setRecoveryError] = useState('')

  if (recovery) {
    return (
      <GroceryFrame page={page} onNavigate={onNavigate}>
        <section className="grocery-panel" role="alert">
          <h1>Grocery data needs attention</h1>
          <p>{recovery.message}</p>
          <p>Nothing was overwritten. Save a copy of the data found, if available, or reset Grocery storage to start fresh.</p>
          <div className="grocery-actions">
            {recovery.raw && <button className="grocery-button secondary" onClick={() => downloadRecoveryBackup(recovery.raw)}>Download found data</button>}
            <button className="grocery-button danger" onClick={() => {
              if (!window.confirm('Reset Grocery data on this device? This cannot be undone.')) return
              try {
                const saved = reset()
                if (!saved) setRecoveryError('Grocery data was cleared, but the new empty dataset could not be saved.')
              } catch (issue) {
                setRecoveryError(issue instanceof Error ? issue.message : 'Could not reset Grocery data.')
              }
            }}>Reset Grocery data</button>
          </div>
          {recoveryError && <p className="grocery-error" role="alert">{recoveryError}</p>}
        </section>
      </GroceryFrame>
    )
  }

  const content: Record<GroceryPage, ReactNode> = {
    inventory: <GroceryInventory />,
    shopping: <GroceryShopping />,
    receipt: <GroceryReceipt />,
    items: <GroceryItems />,
    history: <GroceryHistory />,
    settings: <GrocerySettings />,
  }

  return (
    <GroceryFrame page={page} onNavigate={onNavigate}>
      {saveError && <p className="grocery-save-warning" role="alert">Your latest change could not be saved in this browser. Check available storage and export a backup.</p>}
      {content[page]}
    </GroceryFrame>
  )
}

function GroceryFrame({
  page,
  onNavigate,
  children,
}: {
  page: GroceryPage
  onNavigate: (route: AppRoute) => void
  children: ReactNode
}) {
  return (
    <div className="grocery-app">
      <header className="grocery-header">
        <button className="grocery-brand" onClick={() => onNavigate({ area: 'grocery', page: 'inventory' })}>
          <span className="grocery-brand-mark" aria-hidden="true">▤</span>
          <span><strong>GROCERY</strong><small>HOME INVENTORY</small></span>
        </button>
        <button className="grocery-button secondary grocery-hub-link" onClick={() => onNavigate({ area: 'hub' })}>App hub</button>
      </header>
      <nav className="grocery-nav" aria-label="Grocery">
        {PAGES.map((entry) => (
          <button
            key={entry.id}
            className={entry.id === page ? 'active' : ''}
            aria-current={entry.id === page ? 'page' : undefined}
            onClick={() => onNavigate({ area: 'grocery', page: entry.id })}
          >{entry.label}</button>
        ))}
      </nav>
      <main className="grocery-main">{children}</main>
      <footer className="grocery-footer">Grocery data is stored in this browser on this device. It does not sync.</footer>
    </div>
  )
}
