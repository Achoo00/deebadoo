import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from './lib/store'
import { levelFromXp } from './lib/engine'
import { replayFor } from './lib/store'
import { downloadExport } from './lib/io'
import { COMPLETION_REWARD, PACK_COST, PACK_SIZE, SECRET_RARE_PITY_PACKS, TEN_PACK_COST, walletBalance } from './lib/cards'
import Checklist from './components/Checklist'
import Analytics from './components/Analytics'
import XpTab from './components/XpTab'
import HabitsTab from './components/HabitsTab'
import CategoriesTab from './components/CategoriesTab'
import ImportExportTab from './components/ImportExportTab'
import CardsTab from './components/CardsTab'
import SettingsTab from './components/SettingsTab'
import ErrorBoundary from './components/ErrorBoundary'
import Home from './components/Home'
import LevelEmblem from './components/LevelEmblem'
import Icon, { type IconName } from './components/Icon'
import MusicPlayer from './components/MusicPlayer'
import AppHub from './components/AppHub'
import GroceryApp from './grocery/GroceryApp'
import GroceryErrorBoundary from './grocery/GroceryErrorBoundary'
import { appRouteHash, DEEBADOO_TABS, parseAppRoute } from './lib/routes'
import type { AppRoute, DeebadooTab } from './lib/routes'

const TABS = DEEBADOO_TABS
type Tab = DeebadooTab
const NAV_ITEMS: Record<Tab, { label: string; icon: IconName }> = {
  home: { label: 'Home', icon: 'home' },
  checklist: { label: 'Checklist', icon: 'check' },
  analytics: { label: 'Analytics', icon: 'chart' },
  xp: { label: 'XP & levels', icon: 'sparkles' },
  cards: { label: 'Summons', icon: 'layers' },
  habits: { label: 'Habits', icon: 'habits' },
  categories: { label: 'Categories', icon: 'layers' },
  'import-export': { label: 'Import / Export', icon: 'archive' },
  settings: { label: 'Settings', icon: 'settings' },
}

export default function App() {
  const data = useStore((s) => s.data)
  const saveError = useStore((s) => s.saveError)
  const updateSettings = useStore((s) => s.updateSettings)
  const [route, setRoute] = useState<AppRoute>(() => parseAppRoute(window.location.hash))
  const tab: Tab = route.area === 'deebadoo' ? route.tab : 'home'
  const navigate = (next: AppRoute) => setRoute(next)
  const setTab = (next: Tab) => setRoute({ area: 'deebadoo', tab: next })
  const [popOpen, setPopOpen] = useState(false)
  const popRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const onHash = () => setRoute(parseAppRoute(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])
  useEffect(() => {
    const hash = appRouteHash(route)
    if (window.location.hash.replace(/^#/, '') !== hash) window.location.hash = hash
  }, [route])
  useEffect(() => {
    document.body.classList.toggle('reduce-motion', data.settings.reduceMotion)
  }, [data.settings.reduceMotion])
  useEffect(() => {
    if (!popOpen) return
    const onDoc = (e: MouseEvent) => {
      if (popRef.current && !popRef.current.contains(e.target as Node)) setPopOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPopOpen(false) }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [popOpen])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT') return
      if (route.area !== 'deebadoo') return
      if (e.key === '?') setTab('settings')
      if (e.key === 'n') setTab('habits')
      if (e.key === 't') {
        setTab('checklist')
        window.dispatchEvent(new Event('deebadoo:today'))
      }
      if (tab === 'checklist' && e.key === 'ArrowLeft') window.dispatchEvent(new Event('deebadoo:prevday'))
      if (tab === 'checklist' && e.key === 'ArrowRight') window.dispatchEvent(new Event('deebadoo:nextday'))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [tab, route.area])

  const rep = useMemo(() => replayFor(data), [data])
  const overall = levelFromXp(rep.overall)
  const duelPoints = walletBalance(data.cardGame.transactions)

  // XP gain feedback: chip pop on any increase, toast on level-up.
  const [xpPop, setXpPop] = useState(false)
  const [walletPop, setWalletPop] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const prevXpRef = useRef<number | null>(null)
  const prevLevelRef = useRef<number | null>(null)
  const prevWalletRef = useRef<number | null>(null)
  useEffect(() => {
    const previous = prevWalletRef.current
    prevWalletRef.current = duelPoints
    if (previous === null || previous === duelPoints) return
    setWalletPop(true)
    const timeout = window.setTimeout(() => setWalletPop(false), 650)
    return () => window.clearTimeout(timeout)
  }, [duelPoints])
  useEffect(() => {
    const prevXp = prevXpRef.current
    const prevLevel = prevLevelRef.current
    prevXpRef.current = rep.overall
    prevLevelRef.current = overall.level
    if (prevXp === null || rep.overall <= prevXp) return
    setXpPop(true)
    const t1 = window.setTimeout(() => setXpPop(false), 700)
    let t2: number | undefined
    if (prevLevel !== null && overall.level > prevLevel) {
      setToast(`🎉 Level up! You reached overall level ${overall.level}`)
      t2 = window.setTimeout(() => setToast(null), 3800)
    }
    return () => { window.clearTimeout(t1); if (t2) window.clearTimeout(t2) }
  }, [rep.overall, overall.level])
  const catLevels = useMemo(() => {
    const rows = data.categories.map((c) => ({
      id: c.id, name: c.name, icon: c.icon, color: c.color, xp: rep.perCategory.get(c.id) ?? 0,
    }))
    const uncat = rep.perCategory.get('uncategorized') ?? 0
    if (uncat > 0) rows.push({ id: 'uncat', name: 'Uncategorized', icon: '•', color: '#9a94c7', xp: uncat })
    return rows.sort((a, b) => b.xp - a.xp)
  }, [data.categories, rep])

  if (route.area === 'hub') return <AppHub onNavigate={navigate} />
  if (route.area === 'grocery') {
    return (
      <GroceryErrorBoundary key={`grocery-${route.page}`}>
        <GroceryApp page={route.page} onNavigate={navigate} />
      </GroceryErrorBoundary>
    )
  }

  return (
    <div className="app">
      <aside className="sidebar">
        <a className="logo" href="#home" aria-label="Deebadoo home">
          <span className="logo-mark"><Icon name="sparkles" size={22} /></span>
          <span>DEEBADOO<small>SUMMON RPG</small></span>
        </a>
        <p className="sidebar-label">YOUR SPACE</p>
        <nav className="side-nav" aria-label="Main">
          {TABS.map((t) => (
            <button key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)} aria-current={tab === t ? 'page' : undefined}>
              <span className="side-nav-icon"><Icon name={NAV_ITEMS[t].icon} size={19} /></span>
              <span className="side-nav-copy"><strong>{NAV_ITEMS[t].label}</strong></span>
              {tab === t && <span className="side-nav-active" aria-hidden="true" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="sidebar-footer-icon"><Icon name="archive" size={17} /></span>
          <span><strong>LOCAL SAVE</strong><small>Stored on this device</small></span>
          <span className="online-dot" aria-label="Local storage active" />
        </div>
      </aside>

      <div className="app-main">
        <header className="topbar">
          <div className="topbar-context">
            <span className="topbar-eyebrow"><span className="online-dot" /> YOUR PROGRESS</span>
            <strong>Level {overall.level}<span> · {rep.overall.toLocaleString()} XP</span></strong>
          </div>
          <div className="topbar-actions">
            <button
              className={`wallet-chip${walletPop ? ' wallet-pop' : ''}${duelPoints < 0 ? ' wallet-negative' : ''}`}
              onClick={() => setTab('cards')}
              aria-label={`${duelPoints.toLocaleString()} Duel Points. Open Summons`}
              title="Duel Points earned in-app"
            >
              <span className="wallet-gem" aria-hidden="true">◆</span>
              <span><small>DUEL POINTS</small><strong>{duelPoints.toLocaleString()}</strong></span>
            </button>
            <button className="btn secondary app-hub-button" onClick={() => navigate({ area: 'hub' })}>
              <span aria-hidden="true">⌂</span><span>Apps</span>
            </button>
            <MusicPlayer />
            <div className="xp-level-popover" style={{ position: 'relative' }} ref={popRef}>
              <button
                className={'xp-chip' + (xpPop ? ' xp-pop' : '')}
                aria-expanded={popOpen}
                aria-haspopup="dialog"
                onClick={() => setPopOpen(!popOpen)}
                title="Show category levels"
              >
                <span className="xp-chip-icon"><LevelEmblem level={overall.level} /></span>
                <span className="xp-chip-copy">
                  <b>LEVEL {overall.level}</b>
                  <small>{overall.intoLevel}/{overall.costOfNext} XP TO NEXT LEVEL</small>
                  <span className="progress"><span style={{ width: `${Math.round(overall.progress * 100)}%` }} /></span>
                </span>
              </button>
              {popOpen && (
                <div className="popover" role="dialog" aria-label="Category levels">
                  <h4>Category levels</h4>
                  {catLevels.map((c) => {
                    const li = levelFromXp(c.xp)
                    return (
                      <div className="cat-row" key={c.id}>
                        <div className="r1">
                          <span style={{ color: c.color }}>{c.icon} {c.name}</span>
                          <span className="muted">Lv {li.level} · {c.xp} XP</span>
                        </div>
                        <div className="progress"><div style={{ width: `${Math.round(li.progress * 100)}%` }} /></div>
                      </div>
                    )
                  })}
                  <button className="btn secondary" onClick={() => { setPopOpen(false); setTab('xp') }}>Open XP tab →</button>
                </div>
              )}
            </div>
            <button className="btn secondary export-btn" onClick={() => updateSettings({ lastExportFilename: downloadExport(data) })}>
              <Icon name="download" size={17} /><span>Export data</span>
            </button>
          </div>
        </header>

        {saveError && (
          <div className="banner" role="alert">
            ⚠ Your changes could not be saved to browser storage (it may be full). Your data is still on screen — export a backup now from Import / Export.
          </div>
        )}

        <ErrorBoundary key={tab}>
          <main key={tab} className={tab === 'home' ? 'tab-enter home-main' : 'tab-enter'}>
            {tab === 'home' && <Home />}
            {tab === 'checklist' && <Checklist />}
            {tab === 'analytics' && <Analytics />}
            {tab === 'xp' && <XpTab />}
            {tab === 'cards' && <CardsTab />}
            {tab === 'habits' && <HabitsTab />}
            {tab === 'categories' && <CategoriesTab />}
            {tab === 'import-export' && <ImportExportTab />}
            {tab === 'settings' && <SettingsTab goImportExport={() => setTab('import-export')} />}
          </main>
        </ErrorBoundary>
      </div>

      {toast && (
        <div className="toast" role="status" onClick={() => setToast(null)}>{toast}</div>
      )}

      {!data.settings.onboardingCompleted && (
        <div className="modal-back" role="dialog" aria-modal="true" aria-label="Welcome to Deebadoo">
          <div className="modal">
            <h2>Welcome to Deebadoo 👾</h2>
            <ol>
              <li>Visit <b>Summons</b> to see the active banner, its exact rarity weights, and the Secret Rare guarantee: one within every {SECRET_RARE_PITY_PACKS} packs.</li>
              <li>Create a habit in the <b>Habits</b> tab, then complete each new habit/date check-in from the <b>Checklist</b> to earn XP and {COMPLETION_REWARD} Duel Points.</li>
              <li>Removing a rewarded check-in claws back its Duel Points; if already spent, your balance may go below zero.</li>
              <li>Spend {PACK_COST} DP on one {PACK_SIZE}-card summon or {TEN_PACK_COST} DP on ten packs with an SR+ guarantee. Pulls and duplicate copies are added to your collection.</li>
              <li>Claim your daily login reward and earn Battle Pass progress from new check-ins. Summons also has one-time achievement rewards and rarity-shard crafting.</li>
              <li>Missed a day? Navigate back and record it — backfill is unlimited.</li>
            </ol>
            <p className="small muted">Duel Points and rewards are earned in-game only; there are no real-money purchases. Your collection, reward progress, and guarantee counters stay in this browser.</p>
            <p className="banner">
              Heads up: Deebadoo stores your data <b>only in this browser, on this device</b>. Clearing browser
              data destroys it, and it does not sync between devices. Export a JSON backup from the header or the
              Import / Export tab whenever it matters.
            </p>
            <button className="btn" onClick={() => updateSettings({ onboardingCompleted: true })}>Got it — start collecting</button>
          </div>
        </div>
      )}
    </div>
  )
}
