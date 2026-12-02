import { useEffect, useMemo, useRef, useState } from 'react'
import { useStore } from '../lib/store'
import {
  cacheCatalog,
  collectionCounts,
  COMPLETION_REWARD,
  DEMO_BANNER_ID,
  DEMO_CARDS,
  fetchLobCatalog,
  hasSecretRare,
  LOB_BANNER_ID,
  LOB_SET_NAME,
  PACK_COST,
  PACK_SIZE,
  readCachedCatalog,
  SECRET_RARE_PITY_PACKS,
  walletBalance,
} from '../lib/cards'
import type { CollectibleCard } from '../lib/cards'
import { SAMPLE_CARDS } from '../lib/sampleCards'
import { advanceReveal, skipReveal, startReveal, type RevealProgress } from '../lib/packReveal'

interface ActiveReveal {
  packId: string
  progress: RevealProgress
}

function cardLabel(card: CollectibleCard): string {
  return `${card.name} — ${card.rarity}`
}

export default function CardsTab() {
  const data = useStore((state) => state.data)
  const openPack = useStore((state) => state.openPack)
  const [catalog, setCatalog] = useState<CollectibleCard[]>(DEMO_CARDS)
  const [catalogSource, setCatalogSource] = useState<'demo' | 'ygoprodeck'>('demo')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [revealedPackId, setRevealedPackId] = useState<string | null>(null)
  const [activeReveal, setActiveReveal] = useState<ActiveReveal | null>(null)
  const [systemReducedMotion, setSystemReducedMotion] = useState(false)
  const openPackButtonRef = useRef<HTMLButtonElement>(null)
  const revealDialogRef = useRef<HTMLElement>(null)
  const revealedHeadingRef = useRef<HTMLHeadingElement>(null)
  const hadActiveReveal = useRef(false)
  const balance = walletBalance(data.cardGame.transactions)
  const reducedMotion = data.settings.reduceMotion || systemReducedMotion
  const hasStarterSample = SAMPLE_CARDS.every((card) => data.cardGame.starterCardIds.includes(card.id))
  const counts = useMemo(
    () => collectionCounts(data.cardGame.openedPacks, data.cardGame.starterCardIds),
    [data.cardGame.openedPacks, data.cardGame.starterCardIds],
  )
  const bannerId = catalogSource === 'demo' ? DEMO_BANNER_ID : LOB_BANNER_ID
  const missedSecretRare = data.cardGame.pityByBanner[bannerId] ?? 0
  const guaranteesNextPack = missedSecretRare >= SECRET_RARE_PITY_PACKS - 1
  const hasSecretRareAvailable = hasSecretRare(catalog)
  const bannerName = catalogSource === 'demo' ? 'Practice summon' : `${LOB_SET_NAME} collection`

  useEffect(() => {
    try {
      const cached = readCachedCatalog()
      if (cached) {
        setCatalog(cached)
        setCatalogSource('ygoprodeck')
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load the saved card catalog.')
    }
  }, [])

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)')
    const updatePreference = () => setSystemReducedMotion(preference.matches)
    updatePreference()
    preference.addEventListener('change', updatePreference)
    return () => preference.removeEventListener('change', updatePreference)
  }, [])

  useEffect(() => {
    if (reducedMotion) {
      setActiveReveal((current) => current
        ? { ...current, progress: skipReveal() }
        : current)
    }
  }, [reducedMotion])

  useEffect(() => {
    if (activeReveal) {
      hadActiveReveal.current = true
      revealDialogRef.current?.focus()
    } else if (hadActiveReveal.current) {
      hadActiveReveal.current = false
      const focusTarget = revealedHeadingRef.current ?? openPackButtonRef.current
      focusTarget?.focus()
    }
  }, [activeReveal !== null])

  const catalogById = useMemo(
    () => new Map([...catalog, ...SAMPLE_CARDS].map((card) => [card.id, card])),
    [catalog],
  )
  const owned = useMemo(
    () => Object.entries(counts)
      .map(([id, count]) => ({ card: catalogById.get(id), id, count }))
      .filter((entry): entry is { card: CollectibleCard; id: string; count: number } => !!entry.card)
      .sort((a, b) => a.card.name.localeCompare(b.card.name)),
    [catalogById, counts],
  )
  const activePack = activeReveal
    ? data.cardGame.openedPacks.find((pack) => pack.id === activeReveal.packId)
    : undefined
  const activeCards = activePack?.cardIds
    .map((id) => catalogById.get(id))
    .filter((card): card is CollectibleCard => !!card) ?? []
  const currentCard = activeReveal?.progress.phase === 'cards'
    ? activeCards[activeReveal.progress.revealedCount - 1]
    : undefined
  const revealedPack = data.cardGame.openedPacks.find((pack) => pack.id === revealedPackId)
  const revealedCards = revealedPack?.cardIds
    .map((id) => catalogById.get(id))
    .filter((card): card is CollectibleCard => !!card) ?? []

  useEffect(() => {
    if (!activeReveal || reducedMotion || activeReveal.progress.phase === 'complete') return
    const delay = activeReveal.progress.phase === 'pack'
      ? 1500
      : revealDelay(currentCard)
    const timeout = window.setTimeout(() => {
      setActiveReveal((current) => current
        ? { ...current, progress: advanceReveal(current.progress) }
        : current)
    }, delay)
    return () => window.clearTimeout(timeout)
  }, [activeReveal, currentCard, reducedMotion])

  useEffect(() => {
    if (!activeReveal) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (activeReveal.progress.phase === 'complete') {
          setActiveReveal(null)
        } else {
          setActiveReveal((current) => current
            ? { ...current, progress: skipReveal() }
            : current)
        }
      } else if (event.key === 'Tab') {
        const focusable = revealDialogRef.current?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        )
        if (!focusable?.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && (document.activeElement === first || document.activeElement === revealDialogRef.current)) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === revealDialogRef.current)) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [activeReveal])

  async function loadLobCatalog() {
    setLoading(true)
    setError(null)
    try {
      const cached = readCachedCatalog()
      const cards = cached ?? await fetchLobCatalog()
      if (!cached) cacheCatalog(cards)
      setCatalog(cards)
      setCatalogSource('ygoprodeck')
      setRevealedPackId(null)
      setActiveReveal(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load the LOB catalog.')
    } finally {
      setLoading(false)
    }
  }

  function useDemoCatalog() {
    setCatalog(DEMO_CARDS)
    setCatalogSource('demo')
    setRevealedPackId(null)
    setActiveReveal(null)
    setError(null)
  }

  function handleOpenPack() {
    try {
      openPack(catalog, undefined, bannerId)
      const latest = useStore.getState().data.cardGame.openedPacks.at(-1)
      if (!latest) throw new Error('The pack opened, but its pulls could not be displayed.')
      setRevealedPackId(latest.id)
      setActiveReveal({ packId: latest.id, progress: startReveal(reducedMotion) })
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not open the pack.')
    }
  }

  function advanceActiveReveal() {
    setActiveReveal((current) => current
      ? { ...current, progress: advanceReveal(current.progress) }
      : current)
  }

  function skipActiveReveal() {
    setActiveReveal((current) => current
      ? { ...current, progress: skipReveal() }
      : current)
  }

  function dismissActiveReveal() {
    setActiveReveal(null)
  }

  return (
    <div className="cards-page">
      <section className="panel cards-hero">
        <div>
          <p className="eyebrow">SUMMONS · COLLECTION · PROGRESSION</p>
          <h2>Summons & collection</h2>
          <p className="muted">Build your binder with free Duel Points earned from habit check-ins.</p>
        </div>
        <div className="card-wallet" aria-label={`${balance} Duel Points`}>
          <span>YOUR DUEL POINTS</span>
          <strong>{balance.toLocaleString()}</strong>
          <small>{COMPLETION_REWARD} points per new habit check-in</small>
        </div>
      </section>

      <section className="panel summon-banner" aria-labelledby="active-banner-title">
        <div className="summon-banner-top">
          <div>
            <p className="eyebrow">ACTIVE BANNER · FIVE-CARD SUMMON</p>
            <h2 id="active-banner-title">{bannerName}</h2>
            <p className="muted small">
              {PACK_SIZE} distinct printings per pack · duplicates across packs add to your collection.
            </p>
          </div>
          <button
            ref={openPackButtonRef}
            className="btn summon-button"
            onClick={handleOpenPack}
            disabled={balance < PACK_COST || catalog.length < PACK_SIZE || (guaranteesNextPack && !hasSecretRareAvailable)}
          >
            {balance < PACK_COST ? `Need ${PACK_COST} points` : `Summon · ${PACK_COST} points`}
          </button>
        </div>

        <div className="summon-status">
          <div className="pity-summary">
            <div className="row pity-label">
              <strong>Secret Rare guarantee</strong>
              <span>{missedSecretRare}/{SECRET_RARE_PITY_PACKS} packs</span>
            </div>
            <div
              className="pity-progress"
              role="progressbar"
              aria-label="Packs without a Secret Rare toward guarantee"
              aria-valuenow={missedSecretRare}
              aria-valuemin={0}
              aria-valuemax={SECRET_RARE_PITY_PACKS}
            >
              <span style={{ width: `${(missedSecretRare / SECRET_RARE_PITY_PACKS) * 100}%` }} />
            </div>
            <p className="small muted">
              {guaranteesNextPack
                ? hasSecretRareAvailable
                  ? 'Your next pack is guaranteed to contain a Secret Rare.'
                  : 'This catalog has no Secret Rare available; load a banner catalog with one to use your guarantee.'
                : `At least one Secret Rare is guaranteed within ${SECRET_RARE_PITY_PACKS} packs. Any Secret Rare resets this counter.`}
            </p>
          </div>
          <div className="summon-economy">
            <span>PACK COST <strong>{PACK_COST} DP</strong></span>
            <span>HABIT REWARD <strong>{COMPLETION_REWARD} DP</strong></span>
            <span>REAL-MONEY PURCHASES <strong>NONE</strong></span>
          </div>
        </div>

        <div className="summon-rates">
          <div className="row">
            <strong>Base rarity weights</strong>
            <span className="small muted">per card · guarantee overrides on the 10th pack</span>
          </div>
          <div className="rarity-odds" aria-label="Per-card base rarity weights">
            <span>COMMON <b>60%</b></span>
            <span>RARE <b>25%</b></span>
            <span>SUPER RARE <b>10%</b></span>
            <span>ULTRA RARE <b>4%</b></span>
            <span>SECRET RARE <b>1%</b></span>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="row cards-heading">
          <div>
            <h2>Banner catalog</h2>
            <p className="muted small">
              {catalogSource === 'demo'
                ? 'Using original placeholder cards for testing.'
                : `${LOB_SET_NAME} · edition is not identified by the catalog source.`}
            </p>
          </div>
          <div className="row">
            <button className="btn secondary" onClick={useDemoCatalog}>Use demo cards</button>
            <button className="btn secondary" onClick={loadLobCatalog} disabled={loading}>
              {loading ? 'Loading…' : 'Load LOB set'}
            </button>
          </div>
        </div>
        {catalogSource === 'ygoprodeck' && (
          <p className="banner">
            The provider identifies LOB set printings but does not distinguish First Edition from Unlimited. No card art is loaded.
          </p>
        )}
        {error && <p className="banner" role="alert">{error}</p>}
      </section>

      {revealedPack && !activeReveal && (
        <section className="panel" aria-live="polite">
          <div className="row cards-heading">
            <div>
              <p className="eyebrow">SUMMON HISTORY</p>
              <h2 ref={revealedHeadingRef} tabIndex={-1}>Previously revealed pulls</h2>
            </div>
            <button className="btn secondary" onClick={() => setRevealedPackId(null)}>Dismiss</button>
          </div>
          <div className="card-grid">
            {revealedCards.map((card) => <CardTile card={card} key={card.id} />)}
          </div>
        </section>
      )}

      {activeReveal && activePack && (
        <div className="pack-reveal-backdrop">
          <section
            ref={revealDialogRef}
            className={`pack-reveal-dialog phase-${activeReveal.progress.phase}${currentCard ? ` ${rarityClass(currentCard.rarity)}` : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pack-reveal-title"
            tabIndex={-1}
          >
            <div className="pack-reveal-heading">
              <div>
                <p className="eyebrow">{activeReveal.progress.phase === 'complete' ? 'PULLS SECURED' : 'PACK OPENING'}</p>
                <h2 id="pack-reveal-title">
                  {activeReveal.progress.phase === 'complete' ? 'Your pulls' : 'A new duel begins'}
                </h2>
              </div>
              {activeReveal.progress.phase !== 'complete' && (
                <button className="btn secondary" onClick={skipActiveReveal}>Skip reveal</button>
              )}
            </div>

            {activeReveal.progress.phase === 'pack' && (
              <div className="pack-reveal-pack-stage">
                <button className="sealed-pack" onClick={advanceActiveReveal} aria-label="Reveal the first card">
                  <span className="sealed-pack-sigil" aria-hidden="true">✦</span>
                  <strong>{catalogSource === 'demo' ? 'PRACTICE SUMMON' : 'LOB COLLECTION'}</strong>
                  <small>{PACK_SIZE} CARDS · ONE GUARANTEE</small>
                  <span className="sealed-pack-hint">TAP TO REVEAL</span>
                </button>
                <p className="muted">The cards are sealed. The first reveal is yours when you're ready.</p>
                <button className="btn reveal-action" onClick={advanceActiveReveal}>Reveal first card</button>
              </div>
            )}

            {activeReveal.progress.phase === 'cards' && currentCard && (
              <div className={`pack-reveal-card-stage ${rarityClass(currentCard.rarity)}`}>
                <p className="reveal-count">CARD {activeReveal.progress.revealedCount} <span>/ {PACK_SIZE}</span></p>
                <div className="featured-pull" key={`${activeReveal.packId}:${currentCard.id}`}>
                  <CardTile card={currentCard} className="pack-reveal-card" />
                </div>
                <ol className="reveal-rail" aria-hidden="true">
                  {Array.from({ length: PACK_SIZE }, (_, index) => {
                    const card = activeCards[index]
                    const isRevealed = index < activeReveal.progress.revealedCount
                    return (
                      <li
                        key={card?.id ?? index}
                        className={isRevealed && card ? `revealed ${rarityClass(card.rarity)}` : 'sealed'}
                      >
                        {isRevealed && card
                          ? <><strong>{card.name}</strong><span>{card.rarity}</span></>
                          : <span className="rail-seal">?</span>}
                      </li>
                    )
                  })}
                </ol>
                <div className="reveal-controls">
                  <p className="muted small">The reveal continues automatically. Advance whenever you're ready.</p>
                  <button className="btn reveal-action" onClick={advanceActiveReveal}>
                    {activeReveal.progress.revealedCount === PACK_SIZE ? 'Show all pulls' : 'Reveal next card'}
                  </button>
                </div>
              </div>
            )}

            {activeReveal.progress.phase === 'complete' && (
              <div className="pack-reveal-results">
                <p className="muted">All {activeCards.length} pulls are in your binder. Higher rarities receive a stronger reveal.</p>
                <div className="card-grid">
                  {activeCards.map((card) => <CardTile card={card} key={card.id} />)}
                </div>
                <button className="btn reveal-action" onClick={dismissActiveReveal}>Done</button>
              </div>
            )}

            <p className="sr-only" aria-live="polite" aria-atomic="true">
              {activeReveal.progress.phase === 'pack'
                ? 'Pack opening. The first card will appear shortly. Select reveal first card to continue now.'
                : activeReveal.progress.phase === 'complete'
                  ? `All ${activeCards.length} cards revealed.`
                  : `Card ${activeReveal.progress.revealedCount} of ${PACK_SIZE}: ${currentCard ? cardLabel(currentCard) : 'card details unavailable'}.`}
            </p>
          </section>
        </div>
      )}

      <section className="panel">
        <div className="row cards-heading">
          <div>
            <p className="eyebrow">YOUR INVENTORY</p>
            <h2>Collection binder</h2>
            <p className="muted small">{owned.length} of {catalogById.size} unique printings · {Object.values(counts).reduce((sum, count) => sum + count, 0)} cards total</p>
            {hasStarterSample && (
              <p className="muted small">Includes a five-card LOB starter sample; it does not affect summon history or Duel Points.</p>
            )}
          </div>
        </div>
        {owned.length === 0 ? (
          <p className="muted">Your binder is empty. Earn Duel Points from habits to make your first summon.</p>
        ) : (
          <div className="card-grid">
            {owned.map(({ card, count }) => <CardTile card={card} count={count} key={card.id} />)}
          </div>
        )}
        {data.cardGame.openedPacks.some((pack) => pack.cardIds.some((id) => !catalogById.has(id))) && (
          <p className="muted small">Some saved cards belong to a different catalog. Load that catalog to see their details.</p>
        )}
      </section>

      <section className="panel">
        <h2>Summon history</h2>
        {data.cardGame.openedPacks.length === 0 ? (
          <p className="muted">No packs opened yet.</p>
        ) : (
          <ol className="pack-history">
            {[...data.cardGame.openedPacks].reverse().map((pack) => (
              <li key={pack.id}>
                <span>{new Date(pack.openedAt).toLocaleString()}</span>
                <span>{pack.bannerId === LOB_BANNER_ID ? LOB_SET_NAME : 'Practice summon'} · {pack.cardIds.length} cards · {pack.cost} points</span>
                <button className="text-button" onClick={() => setRevealedPackId(pack.id)}>View pulls</button>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

function CardTile({ card, count, className = '' }: { card: CollectibleCard; count?: number; className?: string }) {
  const content = (
    <>
      {card.imageUrl
        ? <img className="collectible-card-artwork" src={card.imageUrl} alt={`${card.name} artwork from YGOPRODeck`} />
        : <span className="collectible-card-mark" aria-hidden="true">✦</span>}
      <span className="collectible-card-set">{card.setCode}</span>
      <strong>{card.name}</strong>
      <span className="collectible-card-type">{card.type}</span>
      <span className="collectible-card-rarity">{card.rarity}</span>
      {card.edition === 'first-edition' && <span className="collectible-card-edition">1ST EDITION</span>}
      {count !== undefined && count > 1 && <span className="collectible-card-count">×{count}</span>}
    </>
  )
  const cardClassName = `collectible-card rarity-${card.rarity.toLowerCase().replace(/[^a-z]+/g, '-')} ${className}`.trim()

  return card.sourceUrl ? (
    <a className={cardClassName} href={card.sourceUrl} target="_blank" rel="noreferrer" aria-label={`${cardLabel(card)}; source details open in a new tab`}>
      {content}
    </a>
  ) : (
    <article className={cardClassName}>{content}</article>
  )
}

function revealDelay(card: CollectibleCard | undefined): number {
  if (!card) return 1700
  const rarity = card.rarity.toLowerCase()
  if (rarity.includes('secret') || rarity.includes('ultra')) return 2700
  if (rarity.includes('super')) return 2200
  if (rarity.includes('rare')) return 1900
  return 1600
}

function rarityClass(rarity: string): string {
  return `rarity-${rarity.toLowerCase().replace(/[^a-z]+/g, '-')}`
}
