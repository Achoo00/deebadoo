import { useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useStore } from '../lib/store'
import {
  collectionCounts,
  DEMO_BANNER_ID,
  DEMO_CARDS,
  drawPack,
  fetchEnabledCardSets,
  hasSecretRare,
  hasSuperRarePlus,
  LOB_BANNER_ID,
  PACK_COST,
  PACK_SIZE,
  rarityOdds,
  SECRET_RARE_PITY_PACKS,
  TEN_PACK_COST,
  TEN_PACK_COUNT,
  walletBalance,
} from '../lib/cards'
import type { CardSet, CollectibleCard } from '../lib/cards'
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
  mockCards?: CollectibleCard[]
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
  const [enabledSets, setEnabledSets] = useState<CardSet[]>([])
  const [selectedSetId, setSelectedSetId] = useState(DEMO_BANNER_ID)
  const [error, setError] = useState<string | null>(null)
  const [revealedPackIds, setRevealedPackIds] = useState<string[]>([])
  const [activeReveal, setActiveReveal] = useState<ActiveReveal | null>(null)
  const [isStowing, setIsStowing] = useState(false)
  const stowTimerRef = useRef<number | null>(null)
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null)
  const [summonDetailCardId, setSummonDetailCardId] = useState<string | null>(null)
  const [cardIsZoomed, setCardIsZoomed] = useState(false)
  const [collectionSearch, setCollectionSearch] = useState('')
  const [collectionRarity, setCollectionRarity] = useState('all')
  const [collectionAttribute, setCollectionAttribute] = useState('all')
  const [collectionSet, setCollectionSet] = useState('all')
  const [collectionOwnership, setCollectionOwnership] = useState<'all' | 'owned' | 'missing'>('all')
  const [collectionSort, setCollectionSort] = useState<'name' | 'rarity' | 'attribute'>('name')
  const [collectionPage, setCollectionPage] = useState(0)
  const [historyPage, setHistoryPage] = useState(0)
  const [craftRarity, setCraftRarity] = useState<(typeof RARITY_BANDS)[number]>('Common')
  const [craftCardId, setCraftCardId] = useState('')
  const [systemReducedMotion, setSystemReducedMotion] = useState(false)
  const openPackButtonRef = useRef<HTMLButtonElement>(null)
  const revealDialogRef = useRef<HTMLElement>(null)
  const summonDetailDialogRef = useRef<HTMLElement>(null)
  const summonDetailTriggerRef = useRef<HTMLElement | null>(null)
  const hadSummonDetail = useRef(false)
  const revealedHeadingRef = useRef<HTMLHeadingElement>(null)
  const hadActiveReveal = useRef(false)
  const balance = walletBalance(data.cardGame.transactions)
  const ledger = useMemo(() => {
    const txs = [...data.cardGame.transactions].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    const earned = txs.filter((t) => t.amount > 0).reduce((sum, t) => sum + t.amount, 0)
    const spent = txs.filter((t) => t.amount < 0).reduce((sum, t) => sum - t.amount, 0)
    const byReason = new Map<string, { count: number; total: number }>()
    for (const t of txs) {
      const entry = byReason.get(t.reason) ?? { count: 0, total: 0 }
      entry.count += 1
      entry.total += t.amount
      byReason.set(t.reason, entry)
    }
    return { txs, earned, spent, byReason: [...byReason.entries()] }
  }, [data.cardGame.transactions])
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
  const activeSet = enabledSets.find((set) => set.id === selectedSetId)
  const bannerId = catalogSource === 'demo' ? DEMO_BANNER_ID : selectedSetId
  const missedSecretRare = data.cardGame.pityByBanner[bannerId] ?? 0
  const guaranteesNextPack = missedSecretRare >= SECRET_RARE_PITY_PACKS - 1
  const hasSecretRareAvailable = hasSecretRare(catalog)
  const hasSuperRareAvailable = hasSuperRarePlus(catalog)
  const featuredRareCards = useMemo(
    () => {
      const sorted = [...catalog].sort((a, b) => rarityRank(b.rarity) - rarityRank(a.rarity) || a.name.localeCompare(b.name))
      const seenIdentities = new Set<string>()
      const seenNames = new Set<string>()
      return sorted.filter((card) => {
        const identity = collectionCardIdentity(card, card.id)
        const name = card.name.trim().toLocaleLowerCase()
        if (seenIdentities.has(identity) || seenNames.has(name)) return false
        seenIdentities.add(identity)
        seenNames.add(name)
        return true
      }).slice(0, 5)
    },
    [catalog],
  )
  const canOpenTenPack = balance >= TEN_PACK_COST
    && catalog.length >= PACK_SIZE
    && hasSecretRareAvailable
    && hasSuperRareAvailable
  const bannerName = catalogSource === 'demo' ? 'Practice summon' : `${activeSet?.name ?? 'Card set'} collection`

  useEffect(() => {
    let cancelled = false
    fetchEnabledCardSets().then((sets) => {
      if (!cancelled) setEnabledSets(sets)
    }).catch((cause) => {
      if (!cancelled) setError(cause instanceof Error ? cause.message : 'Could not load local card sets.')
    })
    return () => { cancelled = true }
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
    () => new Map([...SAMPLE_CARDS, SEASON_CARD, ...enabledSets.flatMap((set) => set.cards), ...catalog].map((card) => [card.id, card])),
    [catalog, enabledSets],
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
  const ownershipByCard = useMemo(() => {
    const totals = new Map<string, number>()
    for (const [id, count] of Object.entries(counts)) {
      const identity = collectionCardIdentity(catalogById.get(id), id)
      totals.set(identity, (totals.get(identity) ?? 0) + count)
    }
    return totals
  }, [catalogById, counts])
  const archiveCards = useMemo(
    () => [...new Map([...enabledSets.flatMap((set) => set.cards), ...catalog, ...SAMPLE_CARDS, SEASON_CARD]
      .map((card) => [card.id, card] as const)).values()].map((card) => ({
        card,
        id: card.id,
        count: ownershipByCard.get(collectionCardIdentity(card, card.id)) ?? 0,
      })),
    [catalog, enabledSets, ownershipByCard],
  )
  const filteredOwned = useMemo(() => {
    const query = collectionSearch.trim().toLowerCase()
    const rarityOrder = ['secret rare', 'ultra rare', 'super rare', 'rare', 'common']
    const matchingPrintings = archiveCards.filter(({ card, count }) => {
      const matchesQuery = !query || `${card.name} ${card.setCode} ${card.rarity} ${card.attribute ?? ''}`.toLowerCase().includes(query)
      const matchesRarity = collectionRarity === 'all' || card.rarity.toLowerCase() === collectionRarity.toLowerCase()
      const matchesAttribute = collectionAttribute === 'all' || (card.attribute ?? 'Unknown') === collectionAttribute
      const matchesOwnership = collectionOwnership === 'all' || (collectionOwnership === 'owned' ? count > 0 : count === 0)
      const matchesSet = collectionSet === 'all' || card.setName === collectionSet
      return matchesQuery && matchesRarity && matchesAttribute && matchesOwnership && matchesSet
    })
    const uniqueCards = new Map<string, (typeof matchingPrintings)[number]>()
    for (const entry of matchingPrintings) {
      const identity = collectionCardIdentity(entry.card, entry.id)
      if (!uniqueCards.has(identity)) uniqueCards.set(identity, entry)
    }
    return [...uniqueCards.values()].sort((a, b) => {
      if (collectionSort === 'rarity') return rarityOrder.indexOf(a.card.rarity.toLowerCase()) - rarityOrder.indexOf(b.card.rarity.toLowerCase()) || a.card.name.localeCompare(b.card.name)
      if (collectionSort === 'attribute') return (a.card.attribute ?? '').localeCompare(b.card.attribute ?? '') || a.card.name.localeCompare(b.card.name)
      return a.card.name.localeCompare(b.card.name)
    })
  }, [archiveCards, collectionSearch, collectionRarity, collectionAttribute, collectionOwnership, collectionSet, collectionSort])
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
  const activeCards = activeReveal?.mockCards ?? activePacks.flatMap((pack) => pack.cardIds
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
  const summonDetailCard = summonDetailCardId ? catalogById.get(summonDetailCardId) : undefined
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
    if (summonDetailCard) {
      hadSummonDetail.current = true
      summonDetailDialogRef.current?.focus()
    } else if (hadSummonDetail.current) {
      hadSummonDetail.current = false
      summonDetailTriggerRef.current?.focus()
      summonDetailTriggerRef.current = null
    }
  }, [summonDetailCard])

  useEffect(() => {
    if (activeReveal?.progress.phase !== 'pack') return
    const timer = window.setTimeout(() => {
      setActiveReveal((current) => {
        if (!current || current.progress.phase !== 'pack') return current
        return { ...current, progress: advanceReveal(current.progress) }
      })
    }, 1650)
    return () => window.clearTimeout(timer)
  }, [activeReveal?.progress.phase, activeReveal?.packIds])

  useEffect(() => () => {
    if (stowTimerRef.current !== null) window.clearTimeout(stowTimerRef.current)
  }, [])

  useEffect(() => {
    if (!activeReveal && !selectedCard && !summonDetailCard) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        if (summonDetailCard) {
          setSummonDetailCardId(null)
        } else if (!activeReveal) {
          setSelectedCardId(null)
        } else if (activeReveal.progress.phase === 'complete') {
          if (stowTimerRef.current !== null) {
            window.clearTimeout(stowTimerRef.current)
            stowTimerRef.current = null
          }
          setIsStowing(false)
          setActiveReveal(null)
        } else {
          setActiveReveal((current) => current
            ? { ...current, progress: skipReveal(current.progress.totalCards) }
            : current)
        }
        return
      }
      if (activeReveal && activeReveal.progress.phase === 'cards' && (event.key === ' ' || event.key === 'ArrowRight')) {
        const target = event.target as HTMLElement | null
        if (target?.tagName === 'BUTTON') return
        event.preventDefault()
        advanceActiveReveal()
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
      if (event.key === 'Tab' && (activeReveal || summonDetailCard)) {
        const dialog = summonDetailCard ? summonDetailDialogRef.current : revealDialogRef.current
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
  }, [activeReveal, selectedCard, selectedCardIndex, filteredOwned, summonDetailCard])

  useEffect(() => {
    if (!activeReveal && !summonDetailCard) return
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
  }, [activeReveal !== null, summonDetailCard !== undefined])

  function showSummonCardDetails(cardId: string) {
    summonDetailTriggerRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
    setSummonDetailCardId(cardId)
  }

  function selectCardSet(setId: string) {
    if (setId === DEMO_BANNER_ID) {
      setSelectedSetId(DEMO_BANNER_ID)
      useDemoCatalog()
      return
    }
    const set = enabledSets.find((entry) => entry.id === setId)
    if (!set) return
    setError(null)
    setSelectedSetId(set.id)
    setCatalog(set.cards)
    setCatalogSource('ygoprodeck')
    setRevealedPackIds([])
    setActiveReveal(null)
  }

  function useDemoCatalog() {
    setCatalog(DEMO_CARDS)
    setCatalogSource('demo')
    setSelectedSetId(DEMO_BANNER_ID)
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

  function handleTestPack() {
    try {
      const mockCards = drawPack(catalog)
      setRevealedPackIds([])
      setActiveReveal({
        packIds: [],
        mockCards,
        progress: startReveal(reducedMotion || instantOpen, mockCards.length),
      })
      setError(null)
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not open the mock pack.')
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
    if (reducedMotion || instantOpen || isStowing) {
      if (stowTimerRef.current !== null) {
        window.clearTimeout(stowTimerRef.current)
        stowTimerRef.current = null
      }
      setIsStowing(false)
      setActiveReveal(null)
      return
    }

    const dialog = revealDialogRef.current
    const cards = dialog?.querySelectorAll<HTMLElement>('.pack-reveal-results .collectible-card')
    if (!cards?.length) {
      setActiveReveal(null)
      return
    }

    const centerX = window.innerWidth / 2
    const centerY = window.innerHeight * 0.44
    cards.forEach((card, index) => {
      const rect = card.getBoundingClientRect()
      const dx = centerX - (rect.left + rect.width / 2)
      const dy = centerY - (rect.top + rect.height / 2)
      const rot = ((index % 5) - 2) * 2.2
      const delay = Math.min(180, index * 16)
      card.style.setProperty('--stow-dx', `${dx.toFixed(1)}px`)
      card.style.setProperty('--stow-dy', `${dy.toFixed(1)}px`)
      card.style.setProperty('--stow-rot', `${rot.toFixed(1)}deg`)
      card.style.setProperty('--stow-delay', `${delay}ms`)
      card.style.setProperty('--stow-z', `${cards.length - index}`)
    })

    setIsStowing(true)
    stowTimerRef.current = window.setTimeout(() => {
      stowTimerRef.current = null
      setIsStowing(false)
      setActiveReveal(null)
    }, 1150)
  }

  return (
    <div className={`cards-page cards-page-${page}`}>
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
                {featuredRareCards.map((card) => <CardTile card={card} key={card.id} className="featured-rarity-card" onClick={() => showSummonCardDetails(card.id)} />)}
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
              {`Summon · ${PACK_COST} DP`}
            </button>
            <button
              className="btn secondary summon-button ten-pack-button"
              onClick={handleOpenTenPack}
              disabled={!canOpenTenPack}
              aria-label={`Summon ten five-card packs for ${TEN_PACK_COST} Duel Points`}
            >
              {`10 packs · ${TEN_PACK_COST} DP`}
            </button>
            {balance < PACK_COST && (
              <p className="small muted summon-shortfall" role="status">
                Not enough Duel Points yet — a pack costs {PACK_COST} DP, you have {balance} DP
                ({PACK_COST - balance} to go). Complete habits in the Field Log to earn more.
              </p>
            )}
            {balance >= PACK_COST && balance < TEN_PACK_COST && (
              <p className="small muted summon-shortfall" role="status">
                The 10-pack bundle costs {TEN_PACK_COST} DP — you have {balance} DP ({TEN_PACK_COST - balance} to go).
              </p>
            )}
          </div>
        </div>
        {catalog.length >= PACK_SIZE && (!hasSecretRareAvailable || !hasSuperRareAvailable) && (
          <p className="small muted" role="status">
            The 10-pack bundle is unavailable until this catalog includes both a Secret Rare (for pity) and an SR+ card.
          </p>
        )}

        <div className="summon-rates">
          <div className="row">
            <strong>Pull odds per card</strong>
            <span className="small muted">actual rarity chances for each of the {PACK_SIZE} cards, before guarantees</span>
          </div>
          <div className="rarity-odds" aria-label="Actual per-card rarity odds">
            {rarityOdds(catalog).map(({ rarity, percent }) => (
              <span key={rarity} className={rarityClass(rarity)}>{rarity} <b>{percent % 1 === 0 ? percent : percent.toFixed(1)}%</b></span>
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
                : `${activeSet?.name ?? 'Selected set'} · ${catalog.length} printings · artwork loaded locally.`}
            </p>
          </div>
          <div className="row">
            <label className="small">Summon set{' '}
              <select value={selectedSetId} onChange={(event) => selectCardSet(event.target.value)} disabled={enabledSets.length === 0}>
                <option value={DEMO_BANNER_ID}>Practice summon</option>
                {enabledSets.map((set) => <option key={set.id} value={set.id}>{set.name} · {set.cardCount}</option>)}
              </select>
            </label>
          </div>
        </div>
        <details className="developer-menu">
          <summary>Developer</summary>
          <div className="developer-menu-body">
            <button className="btn secondary" onClick={handleTestPack} disabled={catalog.length < PACK_SIZE}>Test pack reveal · no save</button>
            <button className="btn secondary" onClick={useDemoCatalog}>Use demo cards</button>
            <p className="small muted">
              {catalogSource === 'ygoprodeck'
                ? 'Set printings and artwork are built from the local YGOPRODeck archive. Edition status is unknown because the source does not distinguish First Edition from Unlimited.'
                : 'Using original placeholder demo cards; they do not count toward the collection track.'}
            </p>
          </div>
        </details>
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
            {revealedCards.map((card, index) => <CardTile card={card} key={`${card.id}:${index}`} onClick={() => showSummonCardDetails(card.id)} />)}
          </div>
        </section>
      )}

      {activeReveal && (activePacks.length > 0 || (activeReveal.mockCards?.length ?? 0) > 0) && createPortal(
        <div className="pack-reveal-backdrop">
          <section
            ref={revealDialogRef}
            className={`pack-reveal-dialog phase-${activeReveal.progress.phase}${isStowing ? ' is-stowing' : ''}${currentCard ? ` ${rarityClass(currentCard.rarity)}` : telegraphCard ? ` telegraph-${rarityClass(telegraphCard.rarity)}` : ''}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="pack-reveal-title"
            tabIndex={-1}
          >
            {activeReveal.progress.phase === 'pack' && (
              <div className="pack-reveal-heading">
                <div>
                  <p className="eyebrow">Initiating summon</p>
                  <h2 id="pack-reveal-title">{activeReveal.progress.totalCards > PACK_SIZE ? 'Ten-pack summon' : 'Summoning sequence'}</h2>
                </div>
                <button className="reveal-skip" onClick={skipActiveReveal}>Skip</button>
              </div>
            )}

            {activeReveal.progress.phase === 'pack' && (
              <div className="pack-reveal-pack-stage cutscene-stage" onClick={advanceActiveReveal}>
                <div className="cutscene-summon-ring" aria-hidden="true" />
                <button className="sealed-pack cutscene-pack" onClick={(e) => { e.stopPropagation(); advanceActiveReveal() }} aria-label="Reveal the first card now">
                  <span className="sealed-pack-sigil" aria-hidden="true">◆</span>
                  <strong>{catalogSource === 'demo' ? 'PRACTICE SUMMON' : `${activeSet?.name ?? 'CARD SET'} SUMMON`}</strong>
                  <small>{activeReveal.progress.totalCards} CARDS · {activePacks.length > 1 ? 'SR+ GUARANTEED' : 'ONE PACK'}</small>
                  <span className="sealed-pack-hint">CHARGING SUMMON…</span>
                </button>
                <p className="summon-telegraph" aria-live="polite">{telegraphCard ? `${telegraphCard.rarity.toUpperCase()} SIGNATURE DETECTED` : 'SUMMON SIGNATURE DETECTED'}</p>
                <p className="muted small">Tap anywhere to fast-forward</p>
              </div>
            )}

            {activeReveal.progress.phase === 'cards' && currentCard && (
              <div
                className={`pull-scene ${rarityClass(currentCard.rarity)} ${isHighRarity(currentCard.rarity) ? 'pull-scene-premium' : 'pull-scene-standard'}`}
                onClick={advanceActiveReveal}
              >
                <div className="pull-scene-stars" aria-hidden="true" />
                <div className="pull-scene-ring" aria-hidden="true" />
                <div className={`summon-tear-flash${activeReveal.progress.revealedCount === 1 ? ' first-tear' : ''}`} aria-hidden="true" />
                <div className="pull-scene-topline">
                  <span>{activePacks.length > 1 ? 'BUNDLE PULL' : 'SUMMON RESULT'} <b>{activeReveal.progress.revealedCount} / {activeReveal.progress.totalCards}</b></span>
                  <button className="reveal-skip" onClick={(e) => { e.stopPropagation(); skipActiveReveal() }}>Skip</button>
                </div>
                <div className="pull-artwork-wrap" key={`${activeReveal.packIds.join(':')}:${activeReveal.progress.revealedCount}:${currentCard.id}`}>
                  <div className="pull-artwork-aura" aria-hidden="true" />
                  <article className={`pull-artwork-card ${rarityClass(currentCard.rarity)}`} aria-label={`${cardLabel(currentCard)}, pull ${activeReveal.progress.revealedCount} of ${activeReveal.progress.totalCards}`}>
                    {currentCard.imageUrl || currentCard.artworkUrl
                      ? <CardArtwork card={currentCard} alt="" className="pull-artwork-image" />
                      : <div className="pull-artwork-placeholder" aria-hidden="true">
                          <span className="pull-card-sigil">◆</span>
                          <span className="pull-card-frame">{currentCard.setCode}</span>
                        </div>}
                    <RarityBadge rarity={currentCard.rarity} />
                  </article>
                </div>
                <div className="pull-card-caption">
                  <div className="pull-card-identity">
                    <span className="pull-rarity-label">{currentCard.rarity}</span>
                    <strong>{currentCard.name}</strong>
                    <span className="pull-card-subtitle">{currentCard.setCode} · {currentCard.type}</span>
                  </div>
                  <div className="pull-reward-note">
                    <span className="pull-reward-icon" aria-hidden="true">◆</span>
                    {activeReveal.mockCards
                      ? <span><b>Mock pull</b><small>Not saved to collection</small></span>
                      : <span><b>Added to collection</b><small>{counts[currentCard.id] ?? 1} {counts[currentCard.id] === 1 ? 'copy' : 'copies'} owned</small></span>}
                  </div>
                </div>
                <button
                  className="pull-continue"
                  onClick={(e) => { e.stopPropagation(); advanceActiveReveal() }}
                >
                  {activeReveal.progress.revealedCount === activeReveal.progress.totalCards ? 'Complete reveal' : 'Click anywhere for next card'}
                  <span aria-hidden="true">→</span>
                </button>
              </div>
            )}

            {activeReveal.progress.phase === 'complete' && (
              <>
                <div className="pack-reveal-heading">
                  <div>
                    <p className="eyebrow">Cards added</p>
                  <h2 id="pack-reveal-title">{activeReveal.mockCards ? 'Mock pack complete' : 'Your new collection'}</h2>
                  </div>
                </div>
                <div className="pack-reveal-results">
                  <p className="muted">{activeReveal.mockCards
                    ? 'These preview pulls were not saved to your collection.'
                    : `All ${activeCards.length} pulls are in your binder.`}</p>
                  <div className="card-grid">
                    {activeCards.map((card, index) => <CardTile card={card} key={`${card.id}:${index}`} onClick={() => showSummonCardDetails(card.id)} />)}
                  </div>
                  <button className="btn reveal-action" onClick={dismissActiveReveal} disabled={isStowing}>Return to collection</button>
                </div>
                {isStowing && (
                  <div className="stow-deck-box" aria-hidden="true">
                    <div className="deck-box-lid">
                      <span className="deck-box-latch" />
                    </div>
                    <div className="deck-box-slot" />
                    <div className="deck-box-body">
                      <span className="deck-box-emblem">◆</span>
                      <span className="deck-box-label">ARCHIVE VAULT</span>
                    </div>
                  </div>
                )}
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
      {summonDetailCard && createPortal(
        <div className="card-detail-backdrop" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) setSummonDetailCardId(null)
        }}>
          <section
            ref={summonDetailDialogRef}
            className={`card-detail-dialog summon-card-detail-dialog ${rarityClass(summonDetailCard.rarity)}`}
            role="dialog"
            aria-modal="true"
            aria-labelledby="summon-card-detail-title"
            aria-describedby="summon-card-detail-description"
            tabIndex={-1}
          >
            <header className="card-detail-heading">
              <div>
                <p className="eyebrow">Summon card details</p>
                <span className={`card-detail-rarity ${rarityClass(summonDetailCard.rarity)}`}>{summonDetailCard.rarity}</span>
                <h2 id="summon-card-detail-title">{summonDetailCard.name}</h2>
              </div>
              <button className="card-detail-close" onClick={() => setSummonDetailCardId(null)} aria-label="Close card details">×</button>
            </header>
            <div className="card-detail-layout">
              <div className="card-detail-visual">
                <div className="card-detail-image-viewport">
                  <div className={`card-detail-image-frame ${rarityClass(summonDetailCard.rarity)}`}>
                    {summonDetailCard.imageUrl || summonDetailCard.artworkUrl
                      ? <CardArtwork card={summonDetailCard} className="card-detail-image" alt={`${summonDetailCard.name} card artwork`} />
                      : <div className="card-detail-placeholder"><span aria-hidden="true">✦</span></div>}
                  </div>
                </div>
              </div>
              <div className="card-detail-content">
                <div className="card-detail-setline"><span>{summonDetailCard.setName}</span><span>{summonDetailCard.setCode}</span></div>
                <section className="card-detail-text">
                  <h3>Card text</h3>
                  <p id="summon-card-detail-description">{summonDetailCard.description || 'Card text is not available for this card.'}</p>
                </section>
                {(summonDetailCard.attribute || summonDetailCard.race || summonDetailCard.level !== undefined
                  || summonDetailCard.atk !== undefined || summonDetailCard.def !== undefined) && (
                  <dl className="card-detail-stats">
                    {summonDetailCard.attribute && <div><dt>Attribute</dt><dd>{summonDetailCard.attribute}</dd></div>}
                    {summonDetailCard.race && <div><dt>Race</dt><dd>{summonDetailCard.race}</dd></div>}
                    {summonDetailCard.level !== undefined && <div><dt>Level</dt><dd>{summonDetailCard.level}</dd></div>}
                    {summonDetailCard.atk !== undefined && <div><dt>ATK</dt><dd>{summonDetailCard.atk}</dd></div>}
                    {summonDetailCard.def !== undefined && <div><dt>DEF</dt><dd>{summonDetailCard.def}</dd></div>}
                  </dl>
                )}
                <div className="card-detail-ownership">
                  <span>{ownershipByCard.get(collectionCardIdentity(summonDetailCard, summonDetailCard.id)) ?? 0} copies owned</span>
                  <span>Edition unknown</span>
                </div>
                {summonDetailCard.sourceUrl && <a className="btn secondary card-detail-source" href={summonDetailCard.sourceUrl} target="_blank" rel="noreferrer">View source details</a>}
              </div>
            </div>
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
            <p className="muted small">{new Set(archiveCards.filter(({ count }) => count > 0).map(({ card, id }) => collectionCardIdentity(card, id))).size} of {new Set(archiveCards.map(({ card, id }) => collectionCardIdentity(card, id))).size} unique cards owned · {Object.values(counts).reduce((sum, count) => sum + count, 0)} copies total</p>
            {hasStarterSample && (
              <p className="muted small">Includes a five-card LOB starter sample; it does not affect summon history or Duel Points.</p>
            )}
          </div>
          <div className="binder-set-progress">
            <strong>{finiteCollection.ownedCount}/{FINITE_COLLECTION_SIZE}</strong>
            <span>LOB set track · first {FINITE_COLLECTION_SIZE} printings</span>
            <div className="finite-collection-progress" role="progressbar" aria-label="30-card collection completion" aria-valuemin={0} aria-valuemax={FINITE_COLLECTION_SIZE} aria-valuenow={finiteCollection.ownedCount}>
              <span style={{ width: `${finiteCollection.ownedCount / FINITE_COLLECTION_SIZE * 100}%` }} />
            </div>
          </div>
        </div>
        {catalogById.size > 0 && (
          <div className="archive-filters" aria-label="Collection filters">
            <label className="field"><span>SEARCH ARCHIVE</span><input type="search" value={collectionSearch} onChange={(event) => { setCollectionSearch(event.target.value); setCollectionPage(0) }} aria-label="Search cards by name, set code, rarity, or attribute" placeholder="Name, rarity, attribute…" /></label>
            <label className="field"><span>SET</span><select value={collectionSet} onChange={(event) => { setCollectionSet(event.target.value); setCollectionPage(0) }}><option value="all">All sets</option>{[...new Set(archiveCards.map(({ card }) => card.setName))].sort().map((setName) => <option key={setName} value={setName}>{setName}</option>)}</select></label>
            <label className="field"><span>RARITY</span><select value={collectionRarity} onChange={(event) => { setCollectionRarity(event.target.value); setCollectionPage(0) }}><option value="all">All rarities</option>{[...new Set(archiveCards.map(({ card }) => card.rarity))].sort().map((rarity) => <option key={rarity} value={rarity}>{rarity}</option>)}</select></label>
            <label className="field"><span>ATTRIBUTE</span><select value={collectionAttribute} onChange={(event) => { setCollectionAttribute(event.target.value); setCollectionPage(0) }}><option value="all">All attributes</option>{[...new Set(archiveCards.map(({ card }) => card.attribute ?? 'Unknown'))].sort().map((attribute) => <option key={attribute} value={attribute}>{attribute}</option>)}</select></label>
            <label className="field"><span>OWNERSHIP</span><select value={collectionOwnership} onChange={(event) => { setCollectionOwnership(event.target.value as typeof collectionOwnership); setCollectionPage(0) }}><option value="all">Owned + missing</option><option value="owned">Owned</option><option value="missing">Missing</option></select></label>
            <label className="field"><span>SORT BY</span><select value={collectionSort} onChange={(event) => { setCollectionSort(event.target.value as typeof collectionSort); setCollectionPage(0) }}><option value="name">Name</option><option value="rarity">Rarity</option><option value="attribute">Attribute</option></select></label>
            <span className="archive-count">{filteredOwned.length === 0 ? 0 : visibleCollectionPage * COLLECTION_PAGE_SIZE + 1}–{Math.min((visibleCollectionPage + 1) * COLLECTION_PAGE_SIZE, filteredOwned.length)} / {filteredOwned.length}</span>
          </div>
        )}
        {catalogById.size === 0 ? (
          <div className="collection-empty-state">
            <p className="muted">Your binder is empty — no cards have answered a summon yet. Earn Duel Points from habits, then make your first summon.</p>
            <a className="btn secondary" href="#summons">Go to Summons →</a>
          </div>
        ) : filteredOwned.length === 0 ? (
          <p className="muted">No cards match that search — try clearing a filter.</p>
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
                      ? <CardArtwork card={selectedCard} className="card-detail-image" alt={`${selectedCard.name} full card`} />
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
                      {pack.bannerId === DEMO_BANNER_ID
                        ? 'Practice summon'
                        : enabledSets.find((set) => set.id === pack.bannerId)?.name
                          ?? (pack.bannerId === LOB_BANNER_ID ? 'Legend of Blue Eyes White Dragon' : 'Card set')}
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

      <section className="panel dp-ledger" aria-labelledby="dp-ledger-title">
        <p className="eyebrow">Duel Points</p>
        <h2 id="dp-ledger-title">DP ledger</h2>
        <div className="dp-ledger-totals">
          <span>Balance <strong>{balance.toLocaleString()} DP</strong></span>
          <span>Total earned <strong>+{ledger.earned.toLocaleString()} DP</strong></span>
          <span>Total spent <strong>−{ledger.spent.toLocaleString()} DP</strong></span>
        </div>
        {ledger.byReason.length > 0 && (
          <ul className="dp-ledger-summary small">
            {ledger.byReason.map(([reason, entry]) => (
              <li key={reason}>
                <span>{LEDGER_REASON_LABELS[reason] ?? reason}</span>
                <span className="muted">×{entry.count}</span>
                <strong className={entry.total >= 0 ? 'dp-positive' : 'dp-negative'}>
                  {entry.total >= 0 ? '+' : '−'}{Math.abs(entry.total).toLocaleString()} DP
                </strong>
              </li>
            ))}
          </ul>
        )}
        {ledger.txs.length === 0 ? (
          <p className="muted">No Duel Point movement yet — complete a habit in the Field Log and your first entry lands here.</p>
        ) : (
          <>
            <ul className="dp-ledger-rows">
              {ledger.txs.slice(0, 50).map((t) => (
                <li key={t.id}>
                  <span className="dp-ledger-date muted small">{new Date(t.createdAt).toLocaleDateString()}</span>
                  <span className="dp-ledger-reason">{LEDGER_REASON_LABELS[t.reason] ?? t.reason}</span>
                  <strong className={t.amount >= 0 ? 'dp-positive' : 'dp-negative'}>
                    {t.amount >= 0 ? '+' : '−'}{Math.abs(t.amount).toLocaleString()} DP
                  </strong>
                </li>
              ))}
            </ul>
            <p className="muted small">Showing latest {Math.min(50, ledger.txs.length)} of {ledger.txs.length} entries.</p>
          </>
        )}
      </section>
      </>}
    </div>
  )
}

const LEDGER_REASON_LABELS: Record<string, string> = {
  'habit-completion': 'Habit completion',
  'completion-clawback': 'Completion removed (clawback)',
  'pack-purchase': 'Pack purchase',
  'battle-pass-reward': 'Battle Pass reward',
  'daily-login-reward': 'Daily login reward',
  'achievement-reward': 'Achievement reward',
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
  const hasArtwork = Boolean(card.imageUrl || card.artworkUrl)
  const unowned = count === 0
  const foilEnabled = !unowned && isHighRarity(card.rarity)
  const handlePointerMove = foilEnabled
    ? (event: React.PointerEvent<HTMLElement>) => {
        const rect = event.currentTarget.getBoundingClientRect()
        const x = Math.round(((event.clientX - rect.left) / rect.width) * 100)
        const y = Math.round(((event.clientY - rect.top) / rect.height) * 100)
        event.currentTarget.style.setProperty('--foil-x', `${x}%`)
        event.currentTarget.style.setProperty('--foil-y', `${y}%`)
      }
    : undefined
  const handlePointerLeave = foilEnabled
    ? (event: React.PointerEvent<HTMLElement>) => {
        event.currentTarget.style.removeProperty('--foil-x')
        event.currentTarget.style.removeProperty('--foil-y')
      }
    : undefined
  const content = (
    <>
      {hasArtwork
        ? <CardArtwork className="collectible-card-artwork" card={card} alt={`${card.name} artwork from YGOPRODeck`} />
        : <span className="collectible-card-mark" aria-hidden="true">✦</span>}
      <RarityBadge rarity={card.rarity} />
      {count !== undefined && <span className="collectible-card-count" aria-label={`${count} copies owned`}>×{count}</span>}
    </>
  )
  const cardClassName = `collectible-card ${rarityClass(card.rarity)} ${className}${selected ? ' selected' : ''}${foilEnabled ? ' has-foil' : ''}`.trim()

  if (onClick) {
    return (
      <button
        type="button"
        className={cardClassName}
        onClick={onClick}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={`View ${cardLabel(card)} details`}
        aria-pressed={selected}
      >
        {content}
      </button>
    )
  }

  if (unowned) return <article className={cardClassName}>{content}</article>

  return card.sourceUrl ? (
    <a
      className={cardClassName}
      href={card.sourceUrl}
      target="_blank"
      rel="noreferrer"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      aria-label={`${cardLabel(card)}; source details open in a new tab`}
    >
      {content}
    </a>
  ) : (
    <article
      className={cardClassName}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      {content}
    </article>
  )
}

function RarityBadge({ rarity }: { rarity: string }) {
  const abbreviation = rarity.toLowerCase().includes('secret')
    ? 'SE'
    : rarity.toLowerCase().includes('ultra')
      ? 'UR'
      : rarity.toLowerCase().includes('super')
        ? 'SR'
        : rarity.toLowerCase().includes('rare')
          ? 'R'
          : 'C'
  return <span className={`card-rarity-badge ${rarityClass(rarity)}`} title={rarity} aria-label={rarity}>{abbreviation}</span>
}

function CardArtwork({ card, className, alt }: { card: CollectibleCard; className: string; alt: string }) {
  const fallbackUrl = card.artworkUrl && card.artworkUrl !== card.imageUrl ? card.artworkUrl : undefined
  return (
    <img
      className={className}
      src={card.imageUrl ?? card.artworkUrl}
      alt={alt}
      onError={(event) => {
        if (fallbackUrl && event.currentTarget.src !== fallbackUrl) event.currentTarget.src = fallbackUrl
      }}
    />
  )
}

function collectionCardIdentity(card: CollectibleCard | undefined, id: string): string {
  if (card?.source === 'ygoprodeck' || /^\d+:/.test(id)) return id.split(':', 1)[0]
  return id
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
