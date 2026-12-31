import { useEffect, useMemo, useRef, useState } from 'react'
import { replayFor, useStore } from './lib/store'
import { levelFromXp } from './lib/engine'
<<<<<<< HEAD
import { COMPLETION_REWARD, PACK_COST, PACK_SIZE, SECRET_RARE_PITY_PACKS, TEN_PACK_COST, walletBalance } from './lib/cards'
=======
import { replayFor } from './lib/store'
import { PACK_COST, PACK_SIZE, SECRET_RARE_PITY_PACKS, TEN_PACK_COST, walletBalance } from './lib/cards'
>>>>>>> 3c77da0a22808e1f9dd36748b62d4cfed8a2b34d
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
import { appRouteHash, parseAppRoute } from './lib/routes'
import type { AppRoute, DeebadooTab } from './lib/routes'
import { todayKey } from './lib/dates'
import { dailyLoginStatus } from './lib/dailyLogin'

type Tab = DeebadooTab
const NAV_ITEMS: Record<Tab, { label: string; icon: IconName }> = {
  home: { label: 'The Field', icon: 'home' },
  checklist: { label: 'Field log', icon: 'check' },
  analytics: { label: 'Duelist record', icon: 'chart' },
  xp: { label: 'Duelist rank', icon: 'sparkles' },
  summons: { label: 'Summons', icon: 'layers' },
  collection: { label: 'Collection', icon: 'archive' },
  habits: { label: 'Lineup', icon: 'habits' },
  categories: { label: 'Attributes', icon: 'layers' },
  'import-export': { label: 'Save archive', icon: 'archive' },
  settings: { label: 'System', icon: 'settings' },
}

const TERMINAL_DESCRIPTIONS: Record<Tab, string> = {
  home: 'Return to The Field',
  checklist: 'Daily missions',
  summons: 'Open card packs',
  collection: 'Browse owned cards',
  habits: 'Shape your lineup',
  categories: 'Tune your attributes',
  analytics: 'Review your record',
  xp: 'Duelist levels',
  'import-export': 'Save data',
  settings: 'System controls',
}

export default function App() {
  const data = useStore((s) => s.data)
  const saveError = useStore((s) => s.saveError)
  const updateSettings = useStore((s) => s.updateSettings)
  const [route, setRoute] = useState<AppRoute>(() => parseAppRoute(window.location.hash))
  const [checklistDate, setChecklistDate] = useState<string | undefined>()
  const tab: Tab = route.area === 'deebadoo' ? route.tab : 'home'
  const navigate = (next: AppRoute) => {
    setPopOpen(false)
    setTerminalOpen(false)
    setRoute(next)
  }
  const setTab = (next: Tab) => navigate({ area: 'deebadoo', tab: next })
  const [popOpen, setPopOpen] = useState(false)
  const popRef = useRef<HTMLDivElement>(null)
  const [terminalOpen, setTerminalOpen] = useState(false)
  const terminalRef = useRef<HTMLDivElement>(null)
  const claimDailyLoginReward = useStore((s) => s.claimDailyLoginReward)
  const playTabs: Tab[] = ['home', 'checklist', 'summons', 'collection']
  const terminalTabs: Tab[] = ['habits', 'categories', 'analytics', 'xp', 'import-export', 'settings']

  const rep = useMemo(() => replayFor(data), [data])
  const overall = levelFromXp(rep.overall)
  const duelPoints = walletBalance(data.cardGame.transactions)
  const today = todayKey(data.settings.homeTimezone)
  const loginStatus = dailyLoginStatus(data.cardGame.dailyLogin, today)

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
    const reduced = Boolean(data.settings.reduceMotion)
    document.body.classList.toggle('reduce-motion', reduced)
    document.documentElement.classList.toggle('reduce-motion', reduced)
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
    if (!terminalOpen) return
    const onDoc = (e: MouseEvent) => {
      if (terminalRef.current && !terminalRef.current.contains(e.target as Node)) setTerminalOpen(false)
    }
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setTerminalOpen(false) }
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [terminalOpen])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (!el || el.tagName === 'INPUT' || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable) return
      if (route.area !== 'deebadoo') return
      if (e.key === '?') setTab('settings')
      else if (e.key === 'n') setTab('habits')
      else if (e.key === 't') {
        setChecklistDate(today)
        setTab('checklist')
        window.dispatchEvent(new Event('deebadoo:today'))
      } else if (tab === 'checklist' && e.key === 'ArrowLeft') window.dispatchEvent(new Event('deebadoo:prevday'))
      else if (tab === 'checklist' && e.key === 'ArrowRight') window.dispatchEvent(new Event('deebadoo:nextday'))
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [tab, route.area, today])

  // XP & wallet gain feedback: chip pop on increase, toast on level-up.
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
    if (prevLevel !== null && overall.level > prevLevel) {
      setToast(`◆ Level up! You reached overall level ${overall.level}`)
    }
    return () => window.clearTimeout(t1)
  }, [rep.overall, overall.level])
  useEffect(() => {
    if (!toast) return
    const id = window.setTimeout(() => setToast(null), 3800)
    return () => window.clearTimeout(id)
  }, [toast])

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
      <div className="app-main">
        <header className="topbar">
          <a
            className="topbar-brand"
            href="#home"
            onClick={(e) => { e.preventDefault(); setTab('home') }}
            aria-label="Deebadoo — Return to The Field"
          >
            <span className="topbar-brand-mark" aria-hidden="true">◆</span>
            <span className="topbar-brand-text">
              <strong>DEEBADOO</strong>
              <small>DUEL TERMINAL</small>
            </span>
          </a>
          <div className="topbar-actions">
            <div className="xp-level-popover topbar-progression" ref={popRef}>
              <button
                type="button"
                className={'xp-chip' + (xpPop ? ' xp-pop' : '')}
                aria-expanded={popOpen}
                aria-haspopup="dialog"
                onClick={() => setPopOpen((open) => !open)}
                aria-label={`Level ${overall.level}. Open detailed XP progress.`}
                title="Open XP progress"
              >
                <span className="xp-chip-icon"><LevelEmblem level={overall.level} /></span>
                <span className="xp-chip-copy">
                  <b>LEVEL {overall.level}</b>
                  <span className="progress"><span style={{ width: `${Math.round(overall.progress * 100)}%` }} /></span>
                </span>
              </button>
              {popOpen && (
                <div className="popover" role="dialog" aria-label="Duelist XP and attribute levels">
                  <h4>Duelist XP</h4>
                  <div className="xp-detail-summary">
                    <strong>Level {overall.level}</strong>
                    <span>{rep.overall.toLocaleString()} total XP</span>
                    <div className="progress"><div style={{ width: `${Math.round(overall.progress * 100)}%` }} /></div>
                    <small>{Math.round(overall.progress * 100)}% to level {overall.level + 1}</small>
                  </div>
                  <h5 className="xp-detail-heading">Attribute levels</h5>
                  {catLevels.map((c) => {
                    const li = levelFromXp(c.xp)
                    return (
                      <div className="cat-row" key={c.id}>
                        <div className="r1">
                          <span style={{ color: `color-mix(in srgb, ${c.color} 48%, var(--muted))` }}>{c.icon} {c.name}</span>
                          <span className="muted">Lv {li.level} · {c.xp} XP</span>
                        </div>
                        <div className="progress"><div style={{ width: `${Math.round(li.progress * 100)}%` }} /></div>
                      </div>
                    )
                  })}
                  <button type="button" className="btn secondary" onClick={() => setTab('xp')}>Open Duelist rank →</button>
                </div>
              )}
            </div>
            <button
              type="button"
              className={`wallet-chip${walletPop ? ' wallet-pop' : ''}${duelPoints < 0 ? ' wallet-negative' : ''}`}
              onClick={() => setTab('summons')}
              aria-label={`${duelPoints.toLocaleString()} Duel Points. Open Summons`}
            >
              <span className="wallet-gem" aria-hidden="true">◆</span>
              <strong>{duelPoints.toLocaleString()}</strong>
              <span className="wallet-tooltip" role="tooltip">Duel Points</span>
            </button>
            <button
              type="button"
              className={`daily-reward-trigger${loginStatus.claimed ? ' is-claimed' : ' is-ready'}`}
              onClick={() => claimDailyLoginReward(today)}
              disabled={loginStatus.claimed}
              aria-label={loginStatus.claimed
                ? `Daily reward claimed. ${loginStatus.streak}-day streak.`
                : `Claim daily reward: ${loginStatus.reward} Duel Points. ${loginStatus.nextStreak}-day streak.`}
              data-tooltip={loginStatus.claimed ? 'Daily reward claimed' : `Daily reward ready · ${loginStatus.reward} DP`}
            >
              <Icon name="calendar" size={20} />
              {!loginStatus.claimed && <span className="daily-reward-dot" aria-hidden="true" />}
            </button>
            <MusicPlayer />
          </div>
        </header>

        {saveError && (
          <div className="banner" role="alert">
            ⚠ Your changes could not be saved to browser storage (it may be full). Your data is still on screen — export a backup now from Save Archive.
          </div>
        )}

        <ErrorBoundary key={tab === 'summons' || tab === 'collection' ? 'cards' : tab}>
          <main key={tab === 'summons' || tab === 'collection' ? 'cards' : tab} className={tab === 'home' ? 'tab-enter home-main' : 'tab-enter'}>
            {tab === 'home' && <Home />}
            {tab === 'checklist' && <Checklist selectedDate={checklistDate} onDateChange={setChecklistDate} />}
            {tab === 'analytics' && <Analytics onSelectChecklistDate={(date) => { setChecklistDate(date); setTab('checklist') }} />}
            {tab === 'xp' && <XpTab />}
            {(tab === 'summons' || tab === 'collection') && <CardsTab page={tab} />}
            {tab === 'habits' && <HabitsTab />}
            {tab === 'categories' && <CategoriesTab />}
            {tab === 'import-export' && <ImportExportTab />}
            {tab === 'settings' && <SettingsTab goImportExport={() => setTab('import-export')} />}
          </main>
        </ErrorBoundary>
      </div>

      <footer className="game-footer">
        <nav className="game-footer-nav" aria-label="Duel locations">
          {playTabs.map((t) => (
            <button
              type="button"
              key={t}
              className={`game-footer-button${tab === t ? ' active' : ''}`}
              onClick={() => setTab(t)}
              aria-label={NAV_ITEMS[t].label}
              aria-current={tab === t ? 'page' : undefined}
              data-tooltip={NAV_ITEMS[t].label}
            >
              <Icon name={NAV_ITEMS[t].icon} size={21} />
              <span className="footer-tooltip" role="tooltip">{NAV_ITEMS[t].label}</span>
            </button>
          ))}
          <div className="terminal-menu footer-terminal" ref={terminalRef}>
            <button
              type="button"
              className={`game-footer-button terminal-trigger${terminalTabs.includes(tab) ? ' active' : ''}${terminalOpen ? ' open' : ''}`}
              aria-controls="duel-terminal-menu"
              aria-expanded={terminalOpen}
              aria-label={terminalTabs.includes(tab) ? `${NAV_ITEMS[tab].label}, Duel Terminal` : 'Duel Terminal'}
              data-tooltip={terminalTabs.includes(tab) ? NAV_ITEMS[tab].label : 'Duel Terminal'}
              onClick={() => setTerminalOpen((open) => !open)}
            >
              <Icon name="settings" size={21} />
              <span className="footer-tooltip" role="tooltip">{terminalTabs.includes(tab) ? NAV_ITEMS[tab].label : 'Duel Terminal'}</span>
            </button>
            {terminalOpen && (
              <div id="duel-terminal-menu" className="terminal-popover" role="region" aria-label="Duel terminal">
                <span className="terminal-heading">Duel terminal</span>
                {terminalTabs.map((t) => (
                  <button type="button" key={t} className={tab === t ? 'active' : ''} onClick={() => setTab(t)}>
                    <Icon name={NAV_ITEMS[t].icon} size={16} />
                    <span>{NAV_ITEMS[t].label}</span>
                    <small>{TERMINAL_DESCRIPTIONS[t]}</small>
                  </button>
                ))}
                <button type="button" className="terminal-app-gate" onClick={() => navigate({ area: 'hub' })}>
                  <Icon name="arrow-up-right" size={16} />
                  <span>App gate</span>
                  <small>Switch to Grocery</small>
                </button>
              </div>
            )}
          </div>
        </nav>
      </footer>

      {toast && (
        <button
          type="button"
          className="toast"
          role="status"
          onClick={() => setToast(null)}
          style={{ border: 0, fontFamily: 'inherit' }}
        >
          {toast}
        </button>
      )}

      {!data.settings.onboardingCompleted && (
        <div className="modal-back" role="dialog" aria-modal="true" aria-label="Welcome to Deebadoo">
          <div className="modal">
            <h2>◆ Welcome to Deebadoo</h2>
            <ol>
              <li>Visit <b>Summons</b> to see the active banner, its exact rarity weights, and the Secret Rare guarantee: one within every {SECRET_RARE_PITY_PACKS} packs.</li>
<<<<<<< HEAD
              <li>Create a habit in <b>Lineup</b>, then complete each new habit/date check-in from <b>Field log</b> to earn XP and {COMPLETION_REWARD} Duel Points.</li>
=======
              <li>Create a habit in the <b>Habits</b> tab, then complete each new habit/date check-in from the <b>Checklist</b> to earn XP and 10–50 Duel Points (scaled by difficulty).</li>
>>>>>>> 3c77da0a22808e1f9dd36748b62d4cfed8a2b34d
              <li>Removing a rewarded check-in claws back its Duel Points; if already spent, your balance may go below zero.</li>
              <li>Spend {PACK_COST} DP on one {PACK_SIZE}-card summon or {TEN_PACK_COST} DP on ten packs with an SR+ guarantee. Pulls and duplicate copies are added to your collection.</li>
              <li>Claim your daily login reward and earn Battle Pass progress from new check-ins. Summons also has one-time achievement rewards and rarity-shard crafting.</li>
              <li>Missed a day? Navigate back and record it — backfill is unlimited.</li>
            </ol>
            <p className="small muted">Duel Points and rewards are earned in-game only; there are no real-money purchases. Your collection, reward progress, and guarantee counters stay in this browser.</p>
            <p className="banner">
              Heads up: Deebadoo stores your data <b>only in this browser, on this device</b>. Clearing browser
              data destroys it, and it does not sync between devices. Export a JSON backup from Save Archive
              whenever it matters.
            </p>
            <button type="button" className="btn" onClick={() => updateSettings({ onboardingCompleted: true })}>Got it — start collecting</button>
          </div>
        </div>
      )}
    </div>
  )
}