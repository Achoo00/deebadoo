import { useEffect, useMemo, useRef, useState } from 'react'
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
  hasSuperRarePlus,
  LOB_BANNER_ID,
  LOB_SET_NAME,
  PACK_COST,
  PACK_SIZE,
  RARITY_WEIGHTS,
  readCachedCatalog,
  SECRET_RARE_PITY_PACKS,
  TEN_PACK_COST,
  TEN_PACK_COUNT,
  walletBalance,
} from '../lib/cards'
import type { CollectibleCard } from '../lib/cards'
import { SAMPLE_CARDS } from '../lib/sampleCards'
import { advanceReveal, skipReveal, startReveal, type RevealProgress } from '../lib/packReveal'
import {
  battlePassName,
  battlePassTiers,
  currentBattlePass,
  nextBattlePassTier,
  reachedTier,
  rewardLabel,
  SEASON_CARD,
  seasonDaysRemaining,
} from '../lib/battlePass'
import { todayKey } from '../lib/dates'
import { dailyLoginStatus, DAILY_LOGIN_REWARD_DAYS } from '../lib/dailyLogin'
import { buildFiniteCollection, FINITE_COLLECTION_SIZE } from '../lib/finiteCollection'
import { achievementProgress } from '../lib/achievements'
import { CRAFTING_COST, RARITY_BANDS, rarityShards } from '../lib/crafting'
import { rarityBand } from '../lib/cards'

interface ActiveReveal {
  packIds: string[]
  progress: RevealProgress
}

const COLLECTION_PAGE_SIZE = 48
const HISTORY_PAGE_SIZE = 40

function cardLabel(card: CollectibleCard): string {
  return `${card.name} — ${card.rarity}`
}

export default function CardsTab({ page }: { page: 'summons' | 'collection' }) {
  const data = useStore((state) => state.data)
  const openPack = useStore((state) => state.openPack)
  const openTenPack = useStore((state) => state.openTenPack)
  const claimBattlePassTier = useStore((state) => state.claimBattlePassTier)
  const claimDailyLoginReward = useStore((state) => state.claimDailyLoginReward)
  const claimAchievement = useStore((state) => state.claimAchievement)
  const dismantleCard = useStore((state) => state.dismantleCard)
  const craftCard = useStore((state) => state.craftCard)
  const [catalog, setCatalog] = useState<CollectibleCard[]>(DEMO_CARDS)
  const [catalogSource, setCatalogSource] = useState<'demo' | 'ygoprodeck'>('demo')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [revealedPackIds, setRevealedPackIds] = useState<string[]>([])
  const [activeReveal, setActiveReveal] = useState<ActiveReveal | null>(null)
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null)
  const [cardIsZoomed, setCardIsZoomed] = useState(false)
  const [collectionSearch, setCollectionSearch] = useState('')
  const [collectionRarity, setCollectionRarity] = useState('all')
  const [collectionAttribute, setCollectionAttribute] = useState('all')
  const [collectionOwnership, setCollectionOwnership] = useState<'all' | 'owned' | 'missing'>('all')
  const [collectionSort, setCollectionSort] = useState<'name' | 'rarity' | 'attribute'>('name')
  const [collectionPage, setCollectionPage] = useState(0)
  const [historyPage, setHistoryPage] = useState(0)
  const [craftRarity, setCraftRarity] = useState<(typeof RARITY_BANDS)[number]>('Common')
  const [craftCardId, setCraftCardId] = useState('')
  const [systemReducedMotion, setSystemReducedMotion] = useState(false)
  const openPackButtonRef = useRef<HTMLButtonElement>(null)
  const revealDialogRef = useRef<HTMLElement>(null)
  const revealedHeadingRef = useRef<HTMLHeadingElement>(null)
  const hadActiveReveal = useRef(false)
  const balance = walletBalance(data.cardGame.transactions)
  const today = todayKey(data.settings.homeTimezone)
  const battlePass = currentBattlePass(data.cardGame, today)
  const battlePassReached = reachedTier(battlePass)
  const nextTier = nextBattlePassTier(battlePass)
  const battlePassDaysRemaining = seasonDaysRemaining(today)
  const reducedMotion = data.settings.reduceMotion || systemReducedMotion
  const instantOpen = data.settings.instantOpen ?? false
  const hasStarterSample = SAMPLE_CARDS.every((card) => data.cardGame.starterCardIds.includes(card.id))
  const counts = useMemo(
    () => collectionCounts(
      data.cardGame.openedPacks,
      data.cardGame.starterCardIds,
      data.cardGame.seasonCardIds,
      data.cardGame.craftingTransactions ?? [],
    ),
    [data.cardGame.openedPacks, data.cardGame.starterCardIds, data.cardGame.seasonCardIds, data.cardGame.craftingTransactions],
  )
  const loginStatus = dailyLoginStatus(data.cardGame.dailyLogin, today)
  const finiteCollection = useMemo(
    () => buildFiniteCollection(catalogSource === 'ygoprodeck' ? catalog : [], counts),
    [catalog, catalogSource, counts],
  )
  const bannerId = catalogSource === 'demo' ? DEMO_BANNER_ID : LOB_BANNER_ID
  const missedSecretRare = data.cardGame.pityByBanner[bannerId] ?? 0
  const guaranteesNextPack = missedSecretRare >= SECRET_RARE_PITY_PACKS - 1
  const hasSecretRareAvailable = hasSecretRare(catalog)
  const hasSuperRareAvailable = hasSuperRarePlus(catalog)
  const featuredRareCards = useMemo(
    () => [...catalog].sort((a, b) => rarityRank(b.rarity) - rarityRank(a.rarity) || a.name.localeCompare(b.name)).slice(0, 5),
    [catalog],
  )
  const canOpenTenPack = balance >= TEN_PACK_COST
    && catalog.length >= PACK_SIZE
    && hasSecretRareAvailable
    && hasSuperRareAvailable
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
        ? { ...current, progress: skipReveal(current.progress.totalCards) }
        : current)
    }
  }, [reducedMotion])

  const catalogById = useMemo(
    () => new Map([...SAMPLE_CARDS, SEASON_CARD, ...catalog].map((card) => [card.id, card])),
    [catalog],
  )
  const achievements = useMemo(
    () => achievementProgress(data, [...SAMPLE_CARDS, SEASON_CARD, ...catalog]),
    [data, catalog],
  )
  const shardBalances = useMemo(
    () => rarityShards(data.cardGame.craftingTransactions ?? []),
    [data.cardGame.craftingTransactions],
  )
  const craftableCards = useMemo(() => catalog.filter((card) => {
    try { return rarityBand(card.rarity) === craftRarity } catch { return false }
  }), [catalog, craftRarity])
  const selectedCraftCardId = craftableCards.some((card) => card.id === craftCardId)
    ? craftCardId
    : craftableCards[0]?.id ?? ''
  const dismantleCandidates = catalog
    .map((card) => ({ card, copies: counts[card.id] ?? 0 }))
    .filter((entry) => entry.copies > 1)
  const owned = useMemo(
    () => Object.entries(counts)
      .map(([id, count]) => ({ card: catalogById.get(id), id, count }))
      .filter((entry): entry is { card: CollectibleCard; id: string; count: number } => !!entry.card)
      .sort((a, b) => a.card.name.localeCompare(b.card.name)),
    [catalogById, counts],
  )
  const archiveCards = useMemo(
    () => [...catalogById.values()].map((card) => ({ card, id: card.id, count: counts[card.id] ?? 0 })),
    [catalogById, counts],
  )
  const filteredOwned = useMemo(() => {
    const query = collectionSearch.trim().toLowerCase()
    const rarityOrder = ['secret rare', 'ultra rare', 'super rare', 'rare', 'common']
    return archiveCards.filter(({ card, count }) => {
      const matchesQuery = !query || `${card.name} ${card.setCode} ${card.rarity} ${card.attribute ?? ''}`.toLowerCase().includes(query)
      const matchesRarity = collectionRarity === 'all' || card.rarity.toLowerCase() === collectionRarity.toLowerCase()
      const matchesAttribute = collectionAttribute === 'all' || (card.attribute ?? 'Unknown') === collectionAttribute
      const matchesOwnership = collectionOwnership === 'all' || (collectionOwnership === 'owned' ? count > 0 : count === 0)
      return matchesQuery && matchesRarity && matchesAttribute && matchesOwnership
    }).sort((a, b) => {
      if (collectionSort === 'rarity') return rarityOrder.indexOf(a.card.rarity.toLowerCase()) - rarityOrder.indexOf(b.card.rarity.toLowerCase()) || a.card.name.localeCompare(b.card.name)
      if (collectionSort === 'attribute') return (a.card.attribute ?? '').localeCompare(b.card.attribute ?? '') || a.card.name.localeCompare(b.card.name)
      return a.card.name.localeCompare(b.card.name)
    })
  }, [archiveCards, collectionSearch, collectionRarity, collectionAttribute, collectionOwnership, collectionSort])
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
  const visibleHistoryPacks = visiblePacks.filter((pack, index) =>
    !pack.bundleId || visiblePacks.findIndex((candidate) => candidate.bundleId === pack.bundleId) === index,
  )
  const activePacks = activeReveal
    ? data.cardGame.openedPacks.filter((pack) => activeReveal.packIds.includes(pack.id))
    : []
  const activeCards = activePacks.flatMap((pack) => pack.cardIds
    .map((id) => catalogById.get(id))
    .filter((card): card is CollectibleCard => !!card))
  const currentCard = activeReveal?.progress.phase === 'cards'
    ? activeCards[activeReveal.progress.revealedCount - 1]
    : undefined
  const telegraphCard = activeCards.reduce<CollectibleCard | undefined>((best, card) =>
    !best || rarityRank(card.rarity) > rarityRank(best.rarity) ? card : best, undefined)
  const selectedCardIndex = selectedCardId
    ? filteredOwned.findIndex(({ card }) => card.id === selectedCardId)
    : -1
  const selectedCardEntry = selectedCardId
    ? archiveCards.find(({ card }) => card.id === selectedCardId)
    : undefined
  const selectedCard = selectedCardEntry?.card
  const revealedPacks = data.cardGame.openedPacks.filter((pack) => revealedPackIds.includes(pack.id))
  const revealedCards = revealedPacks.flatMap((pack) => pack.cardIds
    .map((id) => catalogById.get(id))
    .filter((card): card is CollectibleCard => !!card))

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

  useEffect(() => setCardIsZoomed(false), [selectedCardId])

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
            ? { ...current, progress: skipReveal(current.progress.totalCards) }
            : current)
        }
        return
      }
      if (!activeReveal && selectedCard && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
        event.preventDefault()
        const nextIndex = selectedCardIndex + (event.key === 'ArrowRight' ? 1 : -1)
        if (nextIndex >= 0 && nextIndex < filteredOwned.length) {
          setSelectedCardId(filteredOwned[nextIndex].card.id)
        }
        return
      }
      if (event.key === 'Tab' && activeReveal) {
        const dialog = revealDialogRef.current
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
  }, [activeReveal, selectedCard, selectedCardIndex, filteredOwned])

  useEffect(() => {
    if (!activeReveal) return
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
  }, [activeReveal !== null])

  async function loadLobCatalog() {
    setLoading(true)
    setError(null)
    try {
      const cached = readCachedCatalog()
      const cards = cached ?? await fetchLobCatalog()
      if (!cached) cacheCatalog(cards)
      setCatalog(cards)
      setCatalogSource('ygoprodeck')
      setRevealedPackIds([])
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
    setRevealedPackIds([])
    setActiveReveal(null)
    setError(null)
  }

  function handleOpenPack() {
    try {
      openPack(catalog, undefined, bannerId)
      const latest = useStore.getState().data.cardGame.openedPacks.at(-1)
      if (!latest) throw new Error('The pack opened, but its pulls could not be displayed.')
      setRevealedPackIds([latest.id])
      setActiveReveal({ packIds: [latest.id], progress: startReveal(reducedMotion || instantOpen, latest.cardIds.length) })
      setHistoryPage(0)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not open the pack.')
    }
  }

  function handleOpenTenPack() {
    try {
      const packIds = openTenPack(catalog, undefined, bannerId)
      const packs = useStore.getState().data.cardGame.openedPacks.filter((pack) => packIds.includes(pack.id))
      const cardCount = packs.reduce((sum, pack) => sum + pack.cardIds.length, 0)
      if (packs.length !== TEN_PACK_COUNT || cardCount !== PACK_SIZE * TEN_PACK_COUNT) {
        throw new Error('The ten-pack summon opened, but its pulls could not be displayed.')
      }
      setRevealedPackIds(packIds)
      setActiveReveal({ packIds, progress: startReveal(reducedMotion || instantOpen, cardCount) })
      setHistoryPage(0)
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not open the ten-pack bundle.')
    }
  }

  function advanceActiveReveal() {
    setActiveReveal((current) => current
      ? { ...current, progress: advanceReveal(current.progress) }
      : current)
  }

  function skipActiveReveal() {
    setActiveReveal((current) => current
      ? { ...current, progress: skipReveal(current.progress.totalCards) }
      : current)
  }

  function dismissActiveReveal() {
    setActiveReveal(null)
  }

  return (
    <div className="cards-page">
      {page === 'summons' && <section className="panel cards-hero">
        <div>
          <p className="eyebrow">{page === 'summons' ? 'Card acquisition' : 'Your collection'}</p>
          <h2>{page === 'summons' ? 'Summons' : 'Collection'}</h2>
          <p className="muted">
            {page === 'summons'
              ? 'Open packs and earn cards with Duel Points from habit check-ins.'
              : 'Browse every card in the catalog, track your progress, and inspect card details.'}
          </p>
        </div>
        <div className="card-wallet" aria-label={`${balance} Duel Points`}>
            <span className="card-wallet-label"><i aria-hidden="true">◆</i> Duel points</span>
          <strong>{balance.toLocaleString()}</strong>
          <small>Earned in-app · {COMPLETION_REWARD} DP per new check-in</small>
        </div>
      </section>}

      {page === 'summons' && <>
      <section className="panel summon-banner" aria-labelledby="active-banner-title">
        <div className="summon-banner-top">
          <div>
            <p className="eyebrow">Current banner / five-card pack</p>
            <h2 id="active-banner-title">{bannerName}</h2>
          </div>
        </div>

        <div className="summon-banner-layout">
          <div className="summon-banner-content">
            <section className="summon-featured" aria-labelledby="featured-rarity-title">
              <h3 id="featured-rarity-title">Rarest cards in this set</h3>
              <div className="summon-featured-grid">
                {featuredRareCards.map((card) => <CardTile card={card} key={card.id} className="featured-rarity-card" />)}
              </div>
            </section>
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
            <p className="small muted">{guaranteesNextPack && hasSecretRareAvailable ? 'Next pack guaranteed.' : `Guarantee within ${SECRET_RARE_PITY_PACKS} packs.`}</p>
          </div>
          </div>
          <div className="summon-actions">
            <button
              ref={openPackButtonRef}
              className="btn summon-button"
              onClick={handleOpenPack}
              disabled={balance < PACK_COST || catalog.length < PACK_SIZE || (guaranteesNextPack && !hasSecretRareAvailable)}
            >
              {balance < PACK_COST ? `Need ${PACK_COST} DP` : `Summon · ${PACK_COST} DP`}
            </button>
            <button
              className="btn secondary summon-button ten-pack-button"
              onClick={handleOpenTenPack}
              disabled={!canOpenTenPack}
              aria-label={`Summon ten five-card packs for ${TEN_PACK_COST} Duel Points`}
            >
              {balance < TEN_PACK_COST ? `10 packs · Need ${TEN_PACK_COST} DP` : `10 packs · ${TEN_PACK_COST} DP`}
            </button>
          </div>
        </div>
        {catalog.length >= PACK_SIZE && (!hasSecretRareAvailable || !hasSuperRareAvailable) && (
          <p className="small muted" role="status">
            The 10-pack bundle is unavailable until this catalog includes both a Secret Rare (for pity) and an SR+ card.
          </p>
        )}

        <div className="summon-rates">
          <div className="row">
            <strong>Base rarity weights</strong>
            <span className="small muted">app-defined weights per card · normalized over rarities available in this catalog</span>
          </div>
          <div className="rarity-odds" aria-label="Per-card base rarity weights">
            {RARITY_WEIGHTS.map(({ rarity, weight }) => (
              <span key={rarity}>{rarity} <b>{weight}%</b></span>
            ))}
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
      </>}

      {page === 'summons' && <>
      {revealedPacks.length > 0 && !activeReveal && (
        <section className="panel" aria-live="polite">
          <div className="row cards-heading">
            <div>
              <p className="eyebrow">Summon history</p>
              <h2 ref={revealedHeadingRef} tabIndex={-1}>Previously revealed pulls</h2>
            </div>
            <button className="btn secondary" onClick={() => setRevealedPackIds([])}>Dismiss</button>
          </div>
          <div className="card-grid">
            {revealedCards.map((card, index) => <CardTile card={card} key={`${card.id}:${index}`} />)}
          </div>
        </section>
      )}

      {activeReveal && activePacks.length > 0 && createPortal(
        <div className="pack-reveal-backdrop">
          <section
            ref={revealDialogRef}
            className={`pack-reveal-dialog phase-${activeReveal.progress.phase}${currentCard ? ` ${rarityClass(currentCard.rarity)}` : telegraphCard ? ` telegraph-${rarityClass(telegraphCard.rarity)}` : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pack-reveal-title"
            tabIndex={-1}
          >
            {activeReveal.progress.phase === 'pack' && (
              <div className="pack-reveal-heading">
                <div>
                  <p className="eyebrow">Opening a pack</p>
                  <h2 id="pack-reveal-title">{activeReveal.progress.totalCards > PACK_SIZE ? 'Ten-pack summon' : 'A new collection begins'}</h2>
                </div>
                <button className="reveal-skip" onClick={skipActiveReveal}>Skip</button>
              </div>
            )}

            {activeReveal.progress.phase === 'pack' && (
              <div className="pack-reveal-pack-stage">
                <button className="sealed-pack" onClick={advanceActiveReveal} aria-label="Reveal the first card">
                  <span className="sealed-pack-sigil" aria-hidden="true">✦</span>
                  <strong>{catalogSource === 'demo' ? 'PRACTICE SUMMON' : 'LOB COLLECTION'}</strong>
                  <small>{activeReveal.progress.totalCards} CARDS · {activePacks.length > 1 ? 'SR+ GUARANTEED' : 'ONE PACK'}</small>
                  <span className="sealed-pack-hint">TAP TO REVEAL</span>
                </button>
                <p className="summon-telegraph" aria-live="polite">{telegraphCard ? `${telegraphCard.rarity.toUpperCase()} SIGNATURE DETECTED` : 'SUMMON SIGNATURE DETECTED'}</p>
                <p className="muted">The cards are sealed. Reveal them at your pace, or skip to all results.</p>
                <button className="btn reveal-action" onClick={advanceActiveReveal}>Reveal first card</button>
              </div>
            )}

            {activeReveal.progress.phase === 'cards' && currentCard && (
              <div className={`pull-scene ${rarityClass(currentCard.rarity)} ${isHighRarity(currentCard.rarity) ? 'pull-scene-premium' : 'pull-scene-standard'}`}>
                <div className="pull-scene-stars" aria-hidden="true" />
                <div className={`summon-tear-flash${activeReveal.progress.revealedCount === 1 ? ' first-tear' : ''}`} aria-hidden="true" />
                <div className="pull-scene-topline">
                  <span>{activePacks.length > 1 ? 'BUNDLE PULL' : 'SUMMON RESULT'} <b>{activeReveal.progress.revealedCount} / {activeReveal.progress.totalCards}</b></span>
                  <button className="reveal-skip" onClick={skipActiveReveal}>Skip</button>
                </div>
                <div className="pull-artwork-wrap" key={`${activeReveal.packIds.join(':')}:${activeReveal.progress.revealedCount}:${currentCard.id}`}>
                  <div className="pull-artwork-aura" aria-hidden="true" />
                  <article className={`pull-artwork-card ${rarityClass(currentCard.rarity)}`} aria-label={`${cardLabel(currentCard)}, pull ${activeReveal.progress.revealedCount} of ${activeReveal.progress.totalCards}`}>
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
                  {activeReveal.progress.revealedCount === activeReveal.progress.totalCards ? 'Complete reveal' : 'Continue'}
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            )}

            {activeReveal.progress.phase === 'complete' && (
              <>
                <div className="pack-reveal-heading">
                  <div>
                    <p className="eyebrow">Cards added</p>
                    <h2 id="pack-reveal-title">Your new collection</h2>
                  </div>
                </div>
                <div className="pack-reveal-results">
                  <p className="muted">All {activeCards.length} pulls are in your binder.</p>
                  <div className="card-grid">
                    {activeCards.map((card, index) => <CardTile card={card} key={`${card.id}:${index}`} />)}
                  </div>
                  <button className="btn reveal-action" onClick={dismissActiveReveal}>Return to collection</button>
                </div>
              </>
            )}

            <p className="sr-only" aria-live="polite" aria-atomic="true">
              {activeReveal.progress.phase === 'pack'
                ? `Pack opening. ${activeReveal.progress.totalCards} cards are ready. Select reveal first card to continue now.`
                : activeReveal.progress.phase === 'complete'
                  ? `All ${activeCards.length} cards revealed.`
                  : `Card ${activeReveal.progress.revealedCount} of ${activeReveal.progress.totalCards}: ${currentCard ? cardLabel(currentCard) : 'card details unavailable'}.`}
            </p>
          </section>
        </div>,
        document.body,
      )}
      </>}

      {page === 'collection' && <>
      <section className="panel collection-binder" aria-labelledby="collection-binder-title">
        <div className="row cards-heading">
          <div>
            <h2 id="collection-binder-title">Collection binder</h2>
            <p className="muted small">{owned.length} of {catalogById.size} unique printings · {Object.values(counts).reduce((sum, count) => sum + count, 0)} cards total</p>
            {hasStarterSample && (
              <p className="muted small">Includes a five-card LOB starter sample; it does not affect summon history or Duel Points.</p>
            )}
          </div>
          <div className="binder-set-progress">
            <strong>{finiteCollection.ownedCount}/{FINITE_COLLECTION_SIZE}</strong>
            <span>LOB set</span>
            <div className="finite-collection-progress" role="progressbar" aria-label="30-card collection completion" aria-valuemin={0} aria-valuemax={FINITE_COLLECTION_SIZE} aria-valuenow={finiteCollection.ownedCount}>
              <span style={{ width: `${finiteCollection.ownedCount / FINITE_COLLECTION_SIZE * 100}%` }} />
            </div>
          </div>
        </div>
        {catalogById.size > 0 && (
          <div className="archive-filters" aria-label="Collection filters">
            <label className="field"><span>SEARCH ARCHIVE</span><input type="search" value={collectionSearch} onChange={(event) => { setCollectionSearch(event.target.value); setCollectionPage(0) }} aria-label="Search cards by name, set code, rarity, or attribute" placeholder="Name, rarity, attribute…" /></label>
            <label className="field"><span>RARITY</span><select value={collectionRarity} onChange={(event) => { setCollectionRarity(event.target.value); setCollectionPage(0) }}><option value="all">All rarities</option>{[...new Set(archiveCards.map(({ card }) => card.rarity))].sort().map((rarity) => <option key={rarity} value={rarity}>{rarity}</option>)}</select></label>
            <label className="field"><span>ATTRIBUTE</span><select value={collectionAttribute} onChange={(event) => { setCollectionAttribute(event.target.value); setCollectionPage(0) }}><option value="all">All attributes</option>{[...new Set(archiveCards.map(({ card }) => card.attribute ?? 'Unknown'))].sort().map((attribute) => <option key={attribute} value={attribute}>{attribute}</option>)}</select></label>
            <label className="field"><span>OWNERSHIP</span><select value={collectionOwnership} onChange={(event) => { setCollectionOwnership(event.target.value as typeof collectionOwnership); setCollectionPage(0) }}><option value="all">Owned + missing</option><option value="owned">Owned</option><option value="missing">Missing</option></select></label>
            <label className="field"><span>SORT BY</span><select value={collectionSort} onChange={(event) => { setCollectionSort(event.target.value as typeof collectionSort); setCollectionPage(0) }}><option value="name">Name</option><option value="rarity">Rarity</option><option value="attribute">Attribute</option></select></label>
            <span className="archive-count">{filteredOwned.length === 0 ? 0 : visibleCollectionPage * COLLECTION_PAGE_SIZE + 1}–{Math.min((visibleCollectionPage + 1) * COLLECTION_PAGE_SIZE, filteredOwned.length)} / {filteredOwned.length}</span>
          </div>
        )}
        {catalogById.size === 0 ? (
          <p className="muted">Your binder is empty. Earn Duel Points from habits to make your first summon.</p>
        ) : filteredOwned.length === 0 ? (
          <p className="muted">No cards match that search.</p>
        ) : (
          <div className={`collection-layout${selectedCard ? ' has-selection' : ''}`}>
            <div className="collection-results">
              <div className="card-grid">
                {visibleOwned.map(({ card, count }) => (
                  <CardTile
                    card={card}
                    count={count}
                    key={card.id}
                    className={count === 0 ? 'unowned-card' : ''}
                    selected={selectedCardId === card.id}
                    onClick={() => setSelectedCardId(card.id)}
                  />
                ))}
              </div>
              {collectionPageCount > 1 && (
                <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}>
                  <button
                    className="btn secondary"
                    onClick={() => setCollectionPage(Math.max(0, visibleCollectionPage - 1))}
                    disabled={visibleCollectionPage === 0}
                  >Previous cards</button>
                  <span className="muted small">Page {visibleCollectionPage + 1} of {collectionPageCount}</span>
                  <button
                    className="btn secondary"
                    onClick={() => setCollectionPage(Math.min(collectionPageCount - 1, visibleCollectionPage + 1))}
                    disabled={visibleCollectionPage >= collectionPageCount - 1}
                  >Next cards</button>
                </div>
              )}
            </div>
            {selectedCard && selectedCardEntry && (
              <section className={`collection-detail-panel ${rarityClass(selectedCard.rarity)}`} aria-labelledby="card-detail-title" aria-describedby="card-detail-description" aria-live="polite">
            <header className="card-detail-heading">
              <div>
                <p className="eyebrow">{selectedCardIndex >= 0 ? `Card ${selectedCardIndex + 1} of ${filteredOwned.length}` : 'Collection card'}</p>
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
                      onClick={() => setSelectedCardId(filteredOwned[selectedCardIndex - 1].card.id)}
                      disabled={selectedCardIndex <= 0}
                      aria-label="Previous card"
                    >
                      ‹
                    </button>
                    <span>{selectedCardIndex >= 0 ? `${selectedCardIndex + 1} / ${filteredOwned.length}` : '—'}</span>
                    <button
                      className="card-detail-nav-button"
                      onClick={() => setSelectedCardId(filteredOwned[selectedCardIndex + 1].card.id)}
                      disabled={selectedCardIndex < 0 || selectedCardIndex >= filteredOwned.length - 1}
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
            )}
          </div>
        )}
        {data.cardGame.openedPacks.some((pack) => pack.cardIds.some((id) => !catalogById.has(id))) && (
          <p className="muted small">Some saved cards belong to a different catalog. Load that catalog to see their details.</p>
        )}
      </section>
      </>}

      {page === 'summons' && <>
      <section className="panel">
        <h2>Summon history</h2>
        {data.cardGame.openedPacks.length === 0 ? (
          <p className="muted">No packs opened yet.</p>
        ) : (
          <>
            <ol className="pack-history">
              {visibleHistoryPacks.map((pack) => {
                const bundlePacks = pack.bundleId
                  ? data.cardGame.openedPacks.filter((candidate) => candidate.bundleId === pack.bundleId)
                  : [pack]
                const bundleTransaction = pack.bundleId
                  ? data.cardGame.transactions.find((transaction) => transaction.id === `bundle:${pack.bundleId}`)
                  : undefined
                const pulls = bundlePacks.flatMap((entry) => entry.cardIds)
                return (
                  <li key={pack.id}>
                    <span>{new Date(pack.openedAt).toLocaleString()}</span>
                    <span>
                      {pack.bannerId === LOB_BANNER_ID ? LOB_SET_NAME : 'Practice summon'}
                      {' · '}
                      {pack.bundleId
                        ? `${bundlePacks.length}-pack bundle · ${pulls.length} cards · ${bundleTransaction ? `${Math.abs(bundleTransaction.amount)} DP total` : 'bundle payment unavailable'}`
                        : `${pack.cardIds.length} cards · ${pack.cost} points`}
                    </span>
                    <button className="text-button" onClick={() => setRevealedPackIds(bundlePacks.map((entry) => entry.id))}>
                      {pack.bundleId ? 'View bundle pulls' : 'View pulls'}
                    </button>
                  </li>
                )
              })}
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
      </>}
    </div>
  )
}

function CardTile({
  card,
  count,
  className = '',
  selected = false,
  onClick,
}: {
  card: CollectibleCard
  count?: number
  className?: string
  selected?: boolean
  onClick?: () => void
}) {
  const artworkUrl = card.artworkUrl ?? card.imageUrl
  const unowned = count === 0
  const content = (
    <>
      {unowned
        ? <span className="collection-silhouette" aria-hidden="true">◆</span>
        : artworkUrl
        ? <img className="collectible-card-artwork" src={artworkUrl} alt={`${card.name} artwork from YGOPRODeck`} />
        : <span className="collectible-card-mark" aria-hidden="true">✦</span>}
      <span className="collectible-card-set">{unowned ? 'NOT ACQUIRED' : card.setCode}</span>
      <strong>{card.name}</strong>
      <span className="collectible-card-type">{unowned ? card.attribute ?? card.type : card.type}</span>
      <span className="collectible-card-rarity">{card.rarity}</span>
      {card.edition === 'first-edition' && <span className="collectible-card-edition">1ST EDITION</span>}
      {count !== undefined && count > 1 && <span className="collectible-card-count">×{count}</span>}
    </>
  )
  const cardClassName = `collectible-card ${rarityClass(card.rarity)} ${className}${selected ? ' selected' : ''}`.trim()

  if (onClick) {
    return (
      <button
        type="button"
        className={cardClassName}
        onClick={onClick}
        aria-label={`View ${cardLabel(card)} details`}
        aria-pressed={selected}
      >
        {content}
      </button>
    )
  }

  if (unowned) return <article className={cardClassName}>{content}</article>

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

function rarityRank(rarity: string): number {
  const normalized = rarity.toLowerCase()
  if (normalized.includes('secret')) return 5
  if (normalized.includes('ultra')) return 4
  if (normalized.includes('super') && !normalized.includes('short')) return 3
  if (normalized.includes('rare')) return 2
  return 1
}
