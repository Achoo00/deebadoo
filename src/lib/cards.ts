import { z } from 'zod'

export type CardSource = 'demo' | 'ygoprodeck'
export type EditionStatus = 'first-edition' | 'unlimited' | 'unknown'
export type RarityBand = 'Common' | 'Rare' | 'Super Rare' | 'Ultra Rare' | 'Secret Rare'

export interface CollectibleCard {
  id: string
  name: string
  setName: string
  setCode: string
  rarity: string
  type: string
  source: CardSource
  sourceUrl?: string
  imageUrl?: string
  artworkUrl?: string
  description?: string
  atk?: number
  def?: number
  level?: number
  attribute?: string
  race?: string
  edition: EditionStatus
}

export interface CardSet {
  id: string
  name: string
  setCode: string
  cardCount: number
  cards: CollectibleCard[]
}

export const LOB_SET_NAME = 'Legend of Blue Eyes White Dragon'
export const LOB_SET_CODE = 'LOB'
export const LOB_BANNER_ID = 'lob-starter'
export const DEMO_BANNER_ID = 'demo-starter'
export const CARD_CATALOG_CACHE_KEY = 'habit-tracker:cards:lob:v3'
export const PACK_SIZE = 5
export const PACK_COST = 100
export const TEN_PACK_COUNT = 10
export const TEN_PACK_COST = PACK_COST * 9
/** Duel Points for a newly recorded completion: 10 per difficulty point (10-50). */
export function completionReward(difficulty: number): number {
  return 10 * Math.min(5, Math.max(1, Math.round(difficulty)))
}
export const SECRET_RARE_PITY_PACKS = 10

export const RARITY_WEIGHTS: Array<{ rarity: RarityBand; weight: number }> = [
  { rarity: 'Common', weight: 60 },
  { rarity: 'Rare', weight: 25 },
  { rarity: 'Super Rare', weight: 10 },
  { rarity: 'Ultra Rare', weight: 4 },
  { rarity: 'Secret Rare', weight: 1 },
]

const cardSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  setName: z.string().min(1),
  setCode: z.string().min(1),
  rarity: z.string().min(1),
  type: z.string().min(1),
  source: z.enum(['demo', 'ygoprodeck']),
  sourceUrl: z.string().url().optional(),
  imageUrl: z.string().min(1).optional(),
  artworkUrl: z.string().min(1).optional(),
  description: z.string().optional(),
  atk: z.number().int().optional(),
  def: z.number().int().optional(),
  level: z.number().int().optional(),
  attribute: z.string().optional(),
  race: z.string().optional(),
  edition: z.enum(['first-edition', 'unlimited', 'unknown']),
})

const cardSetCatalogSchema = z.object({
  version: z.literal(1),
  sets: z.array(z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    setCode: z.string().min(1),
    cardCount: z.number().int().positive(),
    cards: z.array(cardSchema).min(PACK_SIZE),
  })),
})

const apiSchema = z.object({
  data: z.array(z.object({
    id: z.number().int().positive(),
    name: z.string().min(1),
    type: z.string().optional(),
    ygoprodeck_url: z.string().url().optional(),
    card_sets: z.array(z.object({
      set_name: z.string(),
      set_code: z.string(),
      set_rarity: z.string(),
    }).passthrough()).optional(),
    card_images: z.array(z.object({
      image_url: z.string().url(),
      image_url_cropped: z.string().url().nullish(),
    })).optional(),
    desc: z.string().optional(),
    atk: z.number().int().optional(),
    def: z.number().int().optional(),
    level: z.number().int().optional(),
    attribute: z.string().optional(),
    race: z.string().optional(),
  }).passthrough()),
}).passthrough()

export const DEMO_CARDS: CollectibleCard[] = [
  ['Demo Card 001', 'Common'], ['Demo Card 002', 'Common'],
  ['Demo Card 003', 'Common'], ['Demo Card 004', 'Common'],
  ['Demo Card 005', 'Common'], ['Demo Card 006', 'Common'],
  ['Demo Card 007', 'Common'], ['Demo Card 008', 'Common'],
  ['Demo Card 009', 'Rare'], ['Demo Card 010', 'Rare'],
  ['Demo Card 011', 'Rare'], ['Demo Card 012', 'Rare'],
  ['Demo Card 013', 'Super Rare'], ['Demo Card 014', 'Super Rare'],
  ['Demo Card 015', 'Ultra Rare'], ['Demo Card 016', 'Secret Rare'],
].map(([name, rarity], index) => ({
  id: `demo-${String(index + 1).padStart(3, '0')}`,
  name,
  setName: 'Demo Set',
  setCode: 'DEMO',
  rarity,
  type: 'Placeholder',
  source: 'demo',
  edition: 'unknown',
}))

export function rarityBand(value: string): RarityBand {
  const rarity = value.toLowerCase()
  if (rarity.includes('secret')) return 'Secret Rare'
  if (rarity.includes('ultra')) return 'Ultra Rare'
  if (rarity.includes('super short print')) return 'Rare'
  if (rarity.includes('short print')) return 'Common'
  if (rarity.includes('super')) return 'Super Rare'
  if (rarity.includes('common')) return 'Common'
  if (rarity.includes('rare')) return 'Rare'
  throw new Error(`Unsupported card rarity "${value}".`)
}

export function parseLobCatalog(raw: unknown): CollectibleCard[] {
  const parsed = apiSchema.safeParse(raw)
  if (!parsed.success) throw new Error(`Invalid YGOPRODeck response: ${parsed.error.issues[0]?.message}`)

  const cards = new Map<string, CollectibleCard>()
  for (const card of parsed.data.data) {
    for (const printing of card.card_sets ?? []) {
      if (printing.set_name !== LOB_SET_NAME) continue
      rarityBand(printing.set_rarity)
      const id = `${card.id}:${printing.set_code}:${printing.set_rarity}`
      const image = card.card_images?.[0]
      cards.set(id, {
        id,
        name: card.name,
        setName: printing.set_name,
        setCode: printing.set_code,
        rarity: printing.set_rarity,
        type: card.type ?? 'Card',
        source: 'ygoprodeck',
        sourceUrl: card.ygoprodeck_url,
        imageUrl: image?.image_url,
        artworkUrl: image?.image_url_cropped ?? undefined,
        description: card.desc,
        atk: card.atk,
        def: card.def,
        level: card.level,
        attribute: card.attribute,
        race: card.race,
        edition: 'unknown',
      })
    }
  }
  if (cards.size === 0) throw new Error(`YGOPRODeck returned no "${LOB_SET_NAME}" printings.`)
  return [...cards.values()]
}

export async function fetchLobCatalog(fetcher: typeof fetch = fetch): Promise<CollectibleCard[]> {
  const url = new URL('https://db.ygoprodeck.com/api/v7/cardinfo.php')
  url.searchParams.set('cardset', LOB_SET_NAME)
  const response = await fetcher(url)
  if (!response.ok) throw new Error(`YGOPRODeck request failed (${response.status}).`)
  return parseLobCatalog(await response.json())
}

export async function fetchEnabledCardSets(fetcher: typeof fetch = fetch): Promise<CardSet[]> {
  const response = await fetcher('/card-sets/catalog.json')
  if (!response.ok) throw new Error(`Could not load the local card sets (${response.status}).`)
  const parsed = cardSetCatalogSchema.safeParse(await response.json())
  if (!parsed.success) throw new Error(`The generated card set catalog is invalid: ${parsed.error.issues[0]?.message}`)
  return parsed.data.sets
}

export function readCachedCatalog(storage: Pick<Storage, 'getItem'> = localStorage): CollectibleCard[] | null {
  const raw = storage.getItem(CARD_CATALOG_CACHE_KEY)
  if (raw === null) return null
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    throw new Error('The saved card catalog is unreadable. Clear the card catalog cache and reload it.')
  }
  const result = z.array(cardSchema).safeParse(parsed)
  if (!result.success) throw new Error('The saved card catalog is invalid. Clear the card catalog cache and reload it.')
  return result.data
}

export function cacheCatalog(
  cards: CollectibleCard[],
  storage: Pick<Storage, 'setItem'> = localStorage,
): void {
  storage.setItem(CARD_CATALOG_CACHE_KEY, JSON.stringify(cards))
}

/**
 * True per-card rarity probabilities for a catalog: rarity is rolled first
 * from RARITY_WEIGHTS normalized over the rarities actually present, then a
 * printing is chosen uniformly within that rarity — so printing counts
 * (e.g. 358 printings of 126 cards) never skew the rarity odds.
 */
export function rarityOdds(cards: CollectibleCard[]): Array<{ rarity: RarityBand; percent: number }> {
  const available = new Set(cards.map((card) => rarityBand(card.rarity)))
  const choices = RARITY_WEIGHTS.filter((entry) => available.has(entry.rarity))
  const total = choices.reduce((sum, entry) => sum + entry.weight, 0)
  return choices.map((entry) => ({ rarity: entry.rarity, percent: total ? entry.weight / total * 100 : 0 }))
}

export function chooseRarity(available: Set<RarityBand>, random: () => number): RarityBand {
  const choices = RARITY_WEIGHTS.filter((entry) => available.has(entry.rarity))
  const total = choices.reduce((sum, entry) => sum + entry.weight, 0)
  let roll = random() * total
  for (const entry of choices) {
    roll -= entry.weight
    if (roll < 0) return entry.rarity
  }
  return choices[choices.length - 1].rarity
}

export function drawPack(
  cards: CollectibleCard[],
  random: () => number = Math.random,
  guaranteeSecretRare = false,
  guaranteeSuperRare = false,
): CollectibleCard[] {
  if (cards.length < PACK_SIZE) throw new Error(`A pack needs at least ${PACK_SIZE} distinct cards.`)
  const guaranteed = guaranteeSecretRare
    ? cards.filter((card) => rarityBand(card.rarity) === 'Secret Rare')
    : guaranteeSuperRare
      ? cards.filter((card) => ['Super Rare', 'Ultra Rare', 'Secret Rare'].includes(rarityBand(card.rarity)))
      : []
  if (guaranteeSecretRare && guaranteed.length === 0) {
    throw new Error('This banner has no Secret Rare cards available for its guarantee.')
  }
  if (!guaranteeSecretRare && guaranteeSuperRare && guaranteed.length === 0) {
    throw new Error('This banner has no Super Rare or better cards available for its guarantee.')
  }
  const guaranteedCard = guaranteed.length
    ? guaranteed[Math.min(guaranteed.length - 1, Math.floor(random() * guaranteed.length))]
    : undefined
  const remaining = guaranteedCard
    ? cards.filter((card) => card.id !== guaranteedCard.id)
    : [...cards]
  const pack: CollectibleCard[] = []

  for (let i = 0; i < PACK_SIZE - (guaranteedCard ? 1 : 0); i++) {
    const knownRarities = new Set(remaining.map((card) => rarityBand(card.rarity)))
    const rarity = chooseRarity(knownRarities, random)
    const matching = remaining.filter((card) => rarityBand(card.rarity) === rarity)
    const pool = matching.length ? matching : remaining
    const index = Math.min(pool.length - 1, Math.floor(random() * pool.length))
    const chosen = pool[index]
    pack.push(chosen)
    remaining.splice(remaining.findIndex((card) => card.id === chosen.id), 1)
  }
  if (guaranteedCard) pack.push(guaranteedCard)
  return pack
}

export function hasSecretRare(cards: CollectibleCard[]): boolean {
  return cards.some((card) => card.rarity.toLowerCase().includes('secret'))
}

export function hasSuperRarePlus(cards: CollectibleCard[]): boolean {
  return cards.some((card) => {
    const rarity = rarityBand(card.rarity)
    return rarity === 'Super Rare' || rarity === 'Ultra Rare' || rarity === 'Secret Rare'
  })
}

export function walletBalance(transactions: Array<{ amount: number }>): number {
  return transactions.reduce((sum, transaction) => sum + transaction.amount, 0)
}

export function collectionCounts(
  openedPacks: Array<{ cardIds: string[] }>,
  starterCardIds: string[] = [],
  seasonCardIds: string[] = [],
  craftingTransactions: Array<{ kind: 'dismantle' | 'craft'; cardId: string }> = [],
): Record<string, number> {
  const counts: Record<string, number> = {}
  for (const id of starterCardIds) counts[id] = (counts[id] ?? 0) + 1
  for (const id of seasonCardIds) counts[id] = (counts[id] ?? 0) + 1
  for (const pack of openedPacks) {
    for (const id of pack.cardIds) counts[id] = (counts[id] ?? 0) + 1
  }
  for (const transaction of craftingTransactions) {
    counts[transaction.cardId] = (counts[transaction.cardId] ?? 0)
      + (transaction.kind === 'craft' ? 1 : -1)
  }
  return Object.fromEntries(Object.entries(counts).filter(([, count]) => count > 0))
}
