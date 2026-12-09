import Icon from './Icon'
import type { AppRoute } from '../lib/routes'

export default function AppHub({ onNavigate }: { onNavigate: (route: AppRoute) => void }) {
  return (
    <main className="app-hub">
      <header className="hub-header">
        <p className="eyebrow">YOUR SPACE</p>
        <h1>Deebadoo</h1>
        <p>Choose an app to continue. Each area keeps its own tools and local data.</p>
      </header>
      <div className="hub-apps">
        <button className="hub-card" onClick={() => onNavigate({ area: 'deebadoo', tab: 'home' })}>
          <span className="hub-card-icon"><Icon name="sparkles" size={28} /></span>
          <span className="hub-card-copy">
            <strong>Deebadoo</strong>
            <span>Habits, progress, and your card collection.</span>
          </span>
          <span className="hub-card-arrow" aria-hidden="true">→</span>
        </button>
        <button className="hub-card grocery-hub-card" onClick={() => onNavigate({ area: 'grocery', page: 'inventory' })}>
          <span className="hub-card-icon" aria-hidden="true">▤</span>
          <span className="hub-card-copy">
            <strong>Grocery</strong>
            <span>Receipt notes, home inventory, and your shopping list.</span>
          </span>
          <span className="hub-card-arrow" aria-hidden="true">→</span>
        </button>
      </div>
      <p className="hub-local-note">Both apps save data in this browser on this device. Grocery data is separate from Deebadoo progress.</p>
    </main>
  )
}
