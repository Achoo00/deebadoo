import { useEffect, useMemo, useRef, useState, type MouseEvent } from 'react'
import { createPortal } from 'react-dom'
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

const COLLECTION_PAGE_SIZE = 48
const HISTORY_PAGE_SIZE = 40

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
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null)
  const [cardIsZoomed, setCardIsZoomed] = useState(false)
  const [collectionSearch, setCollectionSearch] = useState('')
  const [collectionPage, setCollectionPage] = useState(0)
  const [historyPage, setHistoryPage] = useState(0)
  const [systemReducedMotion, setSystemReducedMotion] = useState(false)
  const openPackButtonRef = useRef<HTMLButtonElement>(null)
  const revealDialogRef = useRef<HTMLElement>(null)
  const cardDetailDialogRef = useRef<HTMLElement>(null)
  const cardDetailTriggerRef = useRef<HTMLButtonElement | null>(null)
  const revealedHeadingRef = useRef<HTMLHeadingElement>(null)
  const hadActiveReveal = useRef(false)
  const hadSelectedCard = useRef(false)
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

  const catalogById = useMemo(
    () => new Map([...SAMPLE_CARDS, ...catalog].map((card) => [card.id, card])),
    [catalog],
  )
  const owned = useMemo(
    () => Object.entries(counts)
      .map(([id, count]) => ({ card: catalogById.get(id), id, count }))
      .filter((entry): entry is { card: CollectibleCard; id: string; count: number } => !!entry.card)
      .sort((a, b) => a.card.name.localeCompare(b.card.name)),
    [catalogById, counts],
  )
  const filteredOwned = useMemo(() => {
    const query = collectionSearch.trim().toLowerCase()
    if (!query) return owned
    return owned.filter(({ card }) =>
      `${card.name} ${card.setCode} ${card.rarity}`.toLowerCase().includes(query),
    )
  }, [collectionSearch, owned])
  const collectionPageCount = Math.ceil(filteredOwned.length / COLLECTION_PAGE_SIZE)
  const visibleCollectionPage = Math.min(collectionPage, Math.max(0, collectionPageCount - 1))
  const visibleOwned = filteredOwned.slice(
    visibleCollectionPage * COLLECTION_PAGE_SIZE,
    (visibleCollectionPage + 1) * COLLECTION_PAGE_SIZE,
  )
  const historyPageCount = Math.ceil(data.cardGame.openedPacks.length / HISTORY_PAGE_SIZE)
  const visibleHistoryPage = Math.min(historyPage, Math.max(0, historyPageCount - 1))
  const historyEnd = data.cardGame.openedPacks.length - visibleHistoryPage * HISTORY_PAGE_SIZE
  const visiblePacks = data.cardGame.openedPacks
    .slice(Math.max(0, historyEnd - HISTORY_PAGE_SIZE), historyEnd)
    .reverse()
  const activePack = activeReveal
    ? data.cardGame.openedPacks.find((pack) => pack.id === activeReveal.packId)
    : undefined
  const activeCards = activePack?.cardIds
    .map((id) => catalogById.get(id))
    .filter((card): card is CollectibleCard => !!card) ?? []
  const currentCard = activeReveal?.progress.phase === 'cards'
    ? activeCards[activeReveal.progress.revealedCount - 1]
    : undefined
  const selectedCardIndex = selectedCardId
    ? owned.findIndex(({ card }) => card.id === selectedCardId)
    : -1
  const selectedCardEntry = selectedCardIndex >= 0 ? owned[selectedCardIndex] : undefined
  const selectedCard = selectedCardEntry?.card
  const revealedPack = data.cardGame.openedPacks.find((pack) => pack.id === revealedPackId)
  const revealedCards = revealedPack?.cardIds
    .map((id) => catalogById.get(id))
    .filter((card): card is CollectibleCard => !!card) ?? []

  useEffect(() => {
    if (activeReveal) {
      hadActiveReveal.current = true
      revealDialogRef.current?.focus()
    } else if (hadActiveReveal.current) {
      hadActiveReveal.current = false
      const focusTarget = revealedHeadingRef.current ?? openPackButtonRef.current
      focusTarget?.focus()
    } else if (selectedCard) {
      if (!hadSelectedCard.current) {
        hadSelectedCard.current = true
        cardDetailDialogRef.current?.focus()
      }
    } else if (hadSelectedCard.current) {
      hadSelectedCard.current = false
      cardDetailTriggerRef.current?.focus()
      cardDetailTriggerRef.current = null
    }
  }, [activeReveal !== null, selectedCardId !== null])

  useEffect(() => setCardIsZoomed(false), [selectedCardId])

  useEffect(() => {
    if (!activeReveal || reducedMotion || activeReveal.progress.phase !== 'pack') return
    const delay = 1500
    const timeout = window.setTimeout(() => {
      setActiveReveal((current) => current
        ? { ...current, progress: advanceReveal(current.progress) }
        : current)
    }, delay)
    return () => window.clearTimeout(timeout)
  }, [activeReveal, reducedMotion])

  useEffect(() => {
    if (!activeReveal && !selectedCard) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (!activeReveal) {
          setSelectedCardId(null)
        } else if (activeReveal.progress.phase === 'complete') {
          setActiveReveal(null)
        } else {
          setActiveReveal((current) => current
            ? { ...current, progress: skipReveal() }
            : current)
        }
        return
      }
      if (!activeReveal && selectedCard && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault()
        const nextIndex = selectedCardIndex + (event.key === 'ArrowRight' ? 1 : -1)
        if (nextIndex >= 0 && nextIndex < owned.length) {
          setSelectedCardId(owned[nextIndex].card.id)
        }
        return
      }
      if (event.key === 'Tab') {
        const dialog = activeReveal ? revealDialogRef.current : cardDetailDialogRef.current
        const focusable = dialog?.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        )
        if (!focusable?.length) return
        const first = focusable[0]
        const last = focusable[focusable.length - 1]
        if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
          event.preventDefault()
          last.focus()
        } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog)) {
          event.preventDefault()
          first.focus()
        }
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [activeReveal, selectedCard, selectedCardIndex, owned])

  useEffect(() => {
    const modalActive = activeReveal !== null || selectedCard !== undefined
    if (!modalActive) return
    const bodyOverflow = document.body.style.overflow
    const rootOverflow = document.documentElement.style.overflow
    const appRoot = document.querySelector('.app')
    const appWasInert = appRoot?.hasAttribute('inert') ?? false
    document.body.style.overflow = 'hidden'
    document.documentElement.style.overflow = 'hidden'
    appRoot?.setAttribute('inert', '')
    return () => {
      document.body.style.overflow = bodyOverflow
      document.documentElement.style.overflow = rootOverflow
      if (!appWasInert) appRoot?.removeAttribute('inert')
    }
  }, [activeReveal !== null || selectedCard !== undefined])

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
      setHistoryPage(0)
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
            The provider identifies LOB set printings but does not distinguish First Edition from Unlimited. Card artwork is supplied by YGOPRODeck.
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

      {activeReveal && activePack && createPortal(
        <div className="pack-reveal-backdrop">
          <section
            ref={revealDialogRef}
            className={`pack-reveal-dialog phase-${activeReveal.progress.phase}${currentCard ? ` ${rarityClass(currentCard.rarity)}` : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pack-reveal-title"
            tabIndex={-1}
          >
            {activeReveal.progress.phase === 'pack' && (
              <div className="pack-reveal-heading">
                <div>
                  <p className="eyebrow">SUMMON SEQUENCE</p>
                  <h2 id="pack-reveal-title">A new collection begins</h2>
                </div>
                <button className="reveal-skip" onClick={skipActiveReveal}>Skip</button>
              </div>
            )}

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
              <div className={`pull-scene ${rarityClass(currentCard.rarity)} ${isHighRarity(currentCard.rarity) ? 'pull-scene-premium' : 'pull-scene-standard'}`}>
                <div className="pull-scene-stars" aria-hidden="true" />
                <div className="pull-scene-topline">
                  <span>SUMMON RESULT <b>{activeReveal.progress.revealedCount} / {PACK_SIZE}</b></span>
                  <button className="reveal-skip" onClick={skipActiveReveal}>Skip</button>
                </div>
                <div className="pull-artwork-wrap" key={`${activeReveal.packId}:${currentCard.id}`}>
                  <div className="pull-artwork-aura" aria-hidden="true" />
                  <article className={`pull-artwork-card ${rarityClass(currentCard.rarity)}`} aria-label={`${cardLabel(currentCard)}, pull ${activeReveal.progress.revealedCount} of ${PACK_SIZE}`}>
                    {currentCard.imageUrl || currentCard.artworkUrl
                      ? <img src={currentCard.imageUrl ?? currentCard.artworkUrl} alt="" className="pull-artwork-image" />
                      : <div className="pull-artwork-placeholder" aria-hidden="true">
                          <span className="pull-card-sigil">✦</span>
                          <span className="pull-card-frame">{currentCard.setCode}</span>
                        </div>}
                  </article>
                </div>
                <div className="pull-card-caption">
                  <div className="pull-card-identity">
                    <span className="pull-rarity-label">{currentCard.rarity}</span>
                    <strong id="pack-reveal-title">{currentCard.name}</strong>
                    <span className="pull-card-subtitle">{currentCard.setName} · {currentCard.type}</span>
                    <span className="pull-star-rating" aria-label={`${isHighRarity(currentCard.rarity) ? 4 : 3} star rarity`}>
                      {'★'.repeat(isHighRarity(currentCard.rarity) ? 4 : 3)}
                    </span>
                  </div>
                  <div className="pull-reward-note">
                    <span className="pull-reward-icon" aria-hidden="true">✦</span>
                    <span><b>Added to collection</b><small>{counts[currentCard.id] ?? 1} {counts[currentCard.id] === 1 ? 'copy' : 'copies'} owned</small></span>
                  </div>
                </div>
                <button className="pull-continue" onClick={advanceActiveReveal}>
                  {activeReveal.progress.revealedCount === PACK_SIZE ? 'Complete reveal' : 'Continue'}
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            )}

            {activeReveal.progress.phase === 'complete' && (
              <>
                <div className="pack-reveal-heading">
                  <div>
                    <p className="eyebrow">PULLS SECURED</p>
                    <h2 id="pack-reveal-title">Your new collection</h2>
                  </div>
                </div>
                <div className="pack-reveal-results">
                  <p className="muted">All {activeCards.length} pulls are in your binder.</p>
                  <div className="card-grid">
                    {activeCards.map((card) => <CardTile card={card} key={card.id} />)}
                  </div>
                  <button className="btn reveal-action" onClick={dismissActiveReveal}>Return to collection</button>
                </div>
              </>
            )}

            <p className="sr-only" aria-live="polite" aria-atomic="true">
              {activeReveal.progress.phase === 'pack'
                ? 'Pack opening. The first card will appear shortly. Select reveal first card to continue now.'
                : activeReveal.progress.phase === 'complete'
                  ? `All ${activeCards.length} cards revealed.`
                  : `Card ${activeReveal.progress.revealedCount} of ${PACK_SIZE}: ${currentCard ? cardLabel(currentCard) : 'card details unavailable'}.`}
            </p>
          </section>
        </div>,
        document.body,
      )}

      {selectedCard && selectedCardEntry && createPortal(
        <div className="card-detail-backdrop">
          <section
            ref={cardDetailDialogRef}
            className="card-detail-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="card-detail-title"
            aria-describedby="card-detail-description"
            tabIndex={-1}
          >
            <header className="card-detail-heading">
              <div>
                <p className="eyebrow">COLLECTION · {selectedCardIndex + 1} OF {owned.length}</p>
                <span className={`card-detail-rarity ${rarityClass(selectedCard.rarity)}`}>{selectedCard.rarity}</span>
                <h2 id="card-detail-title">{selectedCard.name}</h2>
              </div>
              <button
                className="card-detail-close"
                onClick={() => setSelectedCardId(null)}
                aria-label="Close card details"
              >
                ×
              </button>
            </header>

            <div className="card-detail-layout">
              <div className="card-detail-visual">
                <div className={`card-detail-image-viewport${cardIsZoomed ? ' is-zoomed' : ''}`}>
                  <div className={`card-detail-image-frame ${rarityClass(selectedCard.rarity)}`}>
                    {selectedCard.imageUrl || selectedCard.artworkUrl
                      ? <img
                          className="card-detail-image"
                          src={selectedCard.imageUrl ?? selectedCard.artworkUrl}
                          alt={`${selectedCard.name} full card`}
                        />
                      : <div className="card-detail-placeholder">
                          <span aria-hidden="true">✦</span>
                          <small>{selectedCard.setCode}</small>
                        </div>}
                  </div>
                </div>
                <div className="card-detail-image-controls">
                  <button
                    className="btn secondary card-detail-zoom"
                    onClick={() => setCardIsZoomed((zoomed) => !zoomed)}
                    aria-pressed={cardIsZoomed}
                  >
                    {cardIsZoomed ? 'Fit card' : 'Zoom card'}
                  </button>
                  <nav className="card-detail-navigation" aria-label="Collection card navigation">
                    <button
                      className="card-detail-nav-button"
                      onClick={() => setSelectedCardId(owned[selectedCardIndex - 1].card.id)}
                      disabled={selectedCardIndex <= 0}
                      aria-label="Previous card"
                    >
                      ‹
                    </button>
                    <span>{selectedCardIndex + 1} / {owned.length}</span>
                    <button
                      className="card-detail-nav-button"
                      onClick={() => setSelectedCardId(owned[selectedCardIndex + 1].card.id)}
                      disabled={selectedCardIndex >= owned.length - 1}
                      aria-label="Next card"
                    >
                      ›
                    </button>
                  </nav>
                </div>
              </div>

              <div className="card-detail-content">
                <div className="card-detail-setline">
                  <span>{selectedCard.setName}</span>
                  <span>{selectedCard.setCode}</span>
                </div>
                <section className="card-detail-text">
                  <h3>Card text</h3>
                  <p id="card-detail-description">
                    {selectedCard.description || (selectedCard.source === 'ygoprodeck'
                      ? "Load the LOB catalog to show this card's text and stats."
                      : 'Card text is not available for this card.')}
                  </p>
                </section>
                {(selectedCard.attribute || selectedCard.race || selectedCard.level !== undefined
                  || selectedCard.atk !== undefined || selectedCard.def !== undefined) && (
                  <dl className="card-detail-stats">
                    {selectedCard.attribute && <div><dt>Attribute</dt><dd>{selectedCard.attribute}</dd></div>}
                    {selectedCard.race && <div><dt>Race</dt><dd>{selectedCard.race}</dd></div>}
                    {selectedCard.level !== undefined && <div><dt>Level</dt><dd>{selectedCard.level}</dd></div>}
                    {selectedCard.atk !== undefined && <div><dt>ATK</dt><dd>{selectedCard.atk}</dd></div>}
                    {selectedCard.def !== undefined && <div><dt>DEF</dt><dd>{selectedCard.def}</dd></div>}
                  </dl>
                )}
                <div className="card-detail-ownership">
                  <span>{selectedCardEntry.count} {selectedCardEntry.count === 1 ? 'copy' : 'copies'} owned</span>
                  <span>
                    {selectedCard.edition === 'first-edition'
                      ? 'First Edition'
                      : selectedCard.edition === 'unlimited' ? 'Unlimited' : 'Edition unknown'}
                  </span>
                </div>
                {selectedCard.sourceUrl && (
                  <a className="btn secondary card-detail-source" href={selectedCard.sourceUrl} target="_blank" rel="noreferrer">
                    View source details
                  </a>
                )}
              </div>
            </div>
          </section>
        </div>,
        document.body,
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
        {owned.length > 0 && (
          <div className="row" style={{ justifyContent: 'space-between', marginBottom: 14 }}>
            <label className="muted small">
              Search name, set code, or rarity{' '}
              <input
                type="search"
                value={collectionSearch}
                onChange={(event) => {
                  setCollectionSearch(event.target.value)
                  setCollectionPage(0)
                }}
                aria-label="Search collection by card name, set code, or rarity"
                style={{ width: 240, maxWidth: '100%' }}
              />
            </label>
            <span className="muted small">
              Showing {filteredOwned.length === 0 ? 0 : visibleCollectionPage * COLLECTION_PAGE_SIZE + 1}–{Math.min((visibleCollectionPage + 1) * COLLECTION_PAGE_SIZE, filteredOwned.length)} of {filteredOwned.length}
            </span>
          </div>
        )}
        {owned.length === 0 ? (
          <p className="muted">Your binder is empty. Earn Duel Points from habits to make your first summon.</p>
        ) : filteredOwned.length === 0 ? (
          <p className="muted">No cards match that search.</p>
        ) : (
          <div className="card-grid">
            {visibleOwned.map(({ card, count }) => (
              <CardTile
                card={card}
                count={count}
                key={card.id}
                onClick={(event) => {
                  cardDetailTriggerRef.current = event.currentTarget
                  setSelectedCardId(card.id)
                }}
              />
            ))}
          </div>
        )}
        {collectionPageCount > 1 && (
          <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}>
            <button
              className="btn secondary"
              onClick={() => setCollectionPage(Math.max(0, visibleCollectionPage - 1))}
              disabled={visibleCollectionPage === 0}
            >
              Previous cards
            </button>
            <span className="muted small">Page {visibleCollectionPage + 1} of {collectionPageCount}</span>
            <button
              className="btn secondary"
              onClick={() => setCollectionPage(Math.min(collectionPageCount - 1, visibleCollectionPage + 1))}
              disabled={visibleCollectionPage >= collectionPageCount - 1}
            >
              Next cards
            </button>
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
          <>
            <ol className="pack-history">
              {visiblePacks.map((pack) => (
                <li key={pack.id}>
                  <span>{new Date(pack.openedAt).toLocaleString()}</span>
                  <span>{pack.bannerId === LOB_BANNER_ID ? LOB_SET_NAME : 'Practice summon'} · {pack.cardIds.length} cards · {pack.cost} points</span>
                  <button className="text-button" onClick={() => setRevealedPackId(pack.id)}>View pulls</button>
                </li>
              ))}
            </ol>
            {historyPageCount > 1 && (
              <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}>
                <button
                  className="btn secondary"
                  onClick={() => setHistoryPage(Math.max(0, visibleHistoryPage - 1))}
                  disabled={visibleHistoryPage === 0}
                >
                  Newer packs
                </button>
                <span className="muted small">Page {visibleHistoryPage + 1} of {historyPageCount}</span>
                <button
                  className="btn secondary"
                  onClick={() => setHistoryPage(Math.min(historyPageCount - 1, visibleHistoryPage + 1))}
                  disabled={visibleHistoryPage >= historyPageCount - 1}
                >
                  Older packs
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  )
}

function CardTile({
  card,
  count,
  className = '',
  onClick,
}: {
  card: CollectibleCard
  count?: number
  className?: string
  onClick?: (event: MouseEvent<HTMLButtonElement>) => void
}) {
  const artworkUrl = card.artworkUrl ?? card.imageUrl
  const content = (
    <>
      {artworkUrl
        ? <img className="collectible-card-artwork" src={artworkUrl} alt={`${card.name} artwork from YGOPRODeck`} />
        : <span className="collectible-card-mark" aria-hidden="true">✦</span>}
      <span className="collectible-card-set">{card.setCode}</span>
      <strong>{card.name}</strong>
      <span className="collectible-card-type">{card.type}</span>
      <span className="collectible-card-rarity">{card.rarity}</span>
      {card.edition === 'first-edition' && <span className="collectible-card-edition">1ST EDITION</span>}
      {count !== undefined && count > 1 && <span className="collectible-card-count">×{count}</span>}
    </>
  )
  const cardClassName = `collectible-card ${rarityClass(card.rarity)} ${className}`.trim()

  if (onClick) {
    return (
      <button
        type="button"
        className={cardClassName}
        onClick={onClick}
        aria-label={`View ${cardLabel(card)} details`}
        aria-haspopup="dialog"
      >
        {content}
      </button>
    )
  }

  return card.sourceUrl ? (
    <a className={cardClassName} href={card.sourceUrl} target="_blank" rel="noreferrer" aria-label={`${cardLabel(card)}; source details open in a new tab`}>
      {content}
    </a>
  ) : (
    <article className={cardClassName}>{content}</article>
  )
}

function rarityClass(rarity: string): string {
  const normalized = rarity.toLowerCase()
  if (normalized.includes('super short print')) return 'rarity-rare'
  if (normalized.includes('short print')) return 'rarity-common'
  return `rarity-${rarity.toLowerCase().replace(/[^a-z]+/g, '-')}`
}

function isHighRarity(rarity: string): boolean {
  const normalized = rarity.toLowerCase()
  if (normalized.includes('short print')) return false
  return normalized.includes('super') || normalized.includes('ultra') || normalized.includes('secret')
}
