import { create } from 'zustand'
import { createLot, ensureItemName, isValidDateKey, normalizeReceiptText, oldestActiveLot, receiptQuantityText } from './model'
import { GROCERY_STORAGE_KEY, loadGroceryData, saveGroceryData } from './storage'
import { newGroceryData } from './types'
import type {
  GroceryAlias,
  GroceryData,
  GroceryIgnoreRule,
  GroceryItem,
  GroceryLot,
  GroceryReceipt,
  GroceryReceiptLine,
  GroceryShoppingEntry,
  LotStatus,
  NewGroceryItem,
} from './types'

type LotInput = Pick<GroceryLot, 'store' | 'purchaseDate' | 'note' | 'quantityText'>
type PurchaseInput = {
  itemId?: string
  newItem?: NewGroceryItem
  lot: LotInput
}
type ReceiptDraft = {
  store: string
  purchaseDate: string
  rawText: string
  lines: Array<GroceryReceiptLine & { newItem?: NewGroceryItem }>
}

interface GroceryStore {
  data: GroceryData
  saveError: boolean
  recovery: ReturnType<typeof loadGroceryData>['recovery']
  addItem: (input: NewGroceryItem) => string
  updateItem: (id: string, patch: Partial<NewGroceryItem>) => void
  addLot: (itemId: string, input: LotInput) => void
  addPurchase: (input: PurchaseInput) => string
  markOldestLot: (itemId: string, status: LotStatus) => void
  updateLot: (id: string, patch: Partial<Pick<GroceryLot, 'checkByDate' | 'note' | 'status'>>) => void
  addReceipt: (draft: ReceiptDraft) => void
  updateAlias: (id: string, patch: Partial<Pick<GroceryAlias, 'itemId' | 'store' | 'rawExample'>>) => void
  deleteAlias: (id: string) => void
  deleteIgnoreRule: (id: string) => void
  addShoppingEntry: (text: string, itemId?: string | null) => 'added' | 'already-present'
  removeShoppingEntry: (id: string) => void
  hideAutomaticEntry: (itemId: string) => void
  setShoppingChecked: (itemId: string | null, entryId: string | null, checked: boolean) => void
  updateSettings: (patch: Partial<GroceryData['settings']>) => void
  deleteReceipt: (id: string, forgetAliases: boolean) => void
  importReplace: (data: GroceryData) => boolean
  markExported: (at: string) => boolean
  reset: () => boolean
}

const loaded = loadGroceryData()
let generatedId = 0
const id = () => {
  generatedId += 1
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `grocery-${Date.now().toString(36)}-${generatedId.toString(36)}`
}

function commit(set: (state: Partial<GroceryStore>) => void, data: GroceryData): boolean {
  const saved = saveGroceryData(data)
  set({ data, saveError: !saved })
  return saved
}

export const useGroceryStore = create<GroceryStore>((set, get) => ({
  data: loaded.data,
  saveError: false,
  recovery: loaded.recovery,

  addItem: (input) => {
    const name = ensureItemName(input.name)
    if (!name) throw new Error('Enter an item name.')
    validateItem(input, get().data.settings.locations)
    const item: GroceryItem = {
      id: id(),
      name,
      category: input.category,
      location: input.location,
      lowBallDays: input.lowBallDays,
      buyNote: input.buyNote?.trim() ?? '',
      checkNote: input.checkNote?.trim() ?? '',
      storeSection: input.storeSection?.trim() ?? '',
    }
    commit(set, { ...get().data, items: [...get().data.items, item] })
    return item.id
  },

  updateItem: (itemId, patch) => {
    const data = get().data
    const items = data.items.map((item) => {
      if (item.id !== itemId) return item
      const updated = {
          ...item,
          ...patch,
          name: patch.name === undefined ? item.name : ensureItemName(patch.name),
          buyNote: patch.buyNote?.trim() ?? item.buyNote,
          checkNote: patch.checkNote?.trim() ?? item.checkNote,
          storeSection: patch.storeSection?.trim() ?? item.storeSection,
        }
      validateItem(updated, data.settings.locations)
      return updated
    })
    commit(set, { ...data, items })
  },

  addLot: (itemId, input) => {
    get().addPurchase({ itemId, lot: input })
  },

  addPurchase: (input) => {
    const data = get().data
    if (!isValidDateKey(input.lot.purchaseDate)) throw new Error('Enter a valid purchase date.')
    if (input.lot.store.length > 120) throw new Error('Store name must be 120 characters or fewer.')
    if (Boolean(input.itemId) === Boolean(input.newItem)) throw new Error('Choose an existing item or create a new one.')
    const newItem = input.newItem ? buildItem(input.newItem, data.settings.locations) : null
    const item = newItem ?? data.items.find((row) => row.id === input.itemId)
    if (!item) throw new Error('That item no longer exists.')
    const lot = createLot(item, { ...input.lot, receiptId: null }, id())
    commit(set, {
      ...data,
      items: newItem ? [...data.items, newItem] : data.items,
      lots: [...data.lots, lot],
      automaticShoppingEntries: data.automaticShoppingEntries.filter((entry) => entry.itemId !== item.id),
    })
    return item.id
  },

  markOldestLot: (itemId, status) => {
    const data = get().data
    const lot = oldestActiveLot(data, itemId)
    if (!lot) return
    updateLotStatus(set, data, lot.id, status)
  },

  updateLot: (lotId, patch) => {
    const data = get().data
    if (patch.checkByDate !== undefined && patch.checkByDate !== null && !isValidDateKey(patch.checkByDate)) {
      throw new Error('Enter a valid check-by date.')
    }
    if (patch.status) {
      updateLotStatus(set, data, lotId, patch.status, patch)
      return
    }
    commit(set, { ...data, lots: data.lots.map((lot) => lot.id === lotId ? { ...lot, ...patch } : lot) })
  },

  addReceipt: (draft) => {
    const data = get().data
    const storeName = draft.store.trim() || 'Unknown store'
    if (!isValidDateKey(draft.purchaseDate)) throw new Error('Enter a valid receipt purchase date.')
    if (draft.rawText.length > 100_000 || draft.lines.length > 2000
      || draft.lines.some((line) => line.rawText.length > 1000)) {
      throw new Error('Receipt text exceeds the supported size; shorten it or split it into smaller receipts.')
    }
    if (storeName.length > 120) throw new Error('Store name must be 120 characters or fewer.')
    if (draft.lines.some((line) => line.outcome !== 'skipped' && !normalizeReceiptText(line.rawText))) {
      throw new Error('A line containing no letters or numbers cannot be learned. Skip it for this receipt instead.')
    }
    if (draft.lines.some((line) => line.outcome !== 'skipped' && normalizeReceiptText(line.rawText).length > 200)) {
      throw new Error('A receipt line is too long to learn as an alias. Skip it or shorten the pasted line.')
    }
    const receiptId = id()
    const items = [...data.items]
    const lots = [...data.lots]
    const aliases = data.aliases.map((alias) => ({ ...alias, receiptIds: [...alias.receiptIds] }))
    const ignoreRules = data.ignoreRules.map((rule) => ({ ...rule, receiptIds: [...rule.receiptIds] }))
    const receiptLines: GroceryReceiptLine[] = []
    const learnedOutcomeByLine = new Map<string, string>()

    for (const line of draft.lines) {
      if (line.outcome === 'assigned' || line.outcome === 'created') {
        let itemId = line.itemId
        if (line.outcome === 'created' && line.newItem) {
          const item = buildItem(line.newItem, data.settings.locations)
          items.push(item)
          itemId = item.id
        }
        const item = items.find((row) => row.id === itemId)
        if (!item) throw new Error(`Receipt line "${line.rawText}" references a missing item.`)
        validateLearnedOutcome(learnedOutcomeByLine, storeName, line.rawText, `item:${item.id}`)
        receiptLines.push({ id: line.id, rawText: line.rawText, outcome: line.outcome, itemId: item.id })
        lots.push(createLot(item, {
          receiptId,
          store: storeName,
          purchaseDate: draft.purchaseDate,
          note: '',
          quantityText: receiptQuantityText(line.rawText),
        }, id()))
        upsertAlias(aliases, ignoreRules, storeName, line.rawText, item.id, receiptId)
      } else if (line.outcome === 'ignored') {
        validateLearnedOutcome(learnedOutcomeByLine, storeName, line.rawText, 'ignored')
        receiptLines.push({ id: line.id, rawText: line.rawText, outcome: line.outcome, itemId: null })
        upsertIgnore(ignoreRules, aliases, storeName, line.rawText, receiptId)
      } else {
        receiptLines.push({ id: line.id, rawText: line.rawText, outcome: 'skipped', itemId: null })
      }
    }
    const receipt: GroceryReceipt = {
      id: receiptId,
      store: storeName,
      purchaseDate: draft.purchaseDate,
      processedAt: new Date().toISOString(),
      rawText: draft.rawText,
      lines: receiptLines,
    }

    const restockedIds = new Set(lots.filter((lot) => lot.receiptId === receiptId).map((lot) => lot.itemId))
    commit(set, {
      ...data,
      items,
      lots,
      aliases,
      ignoreRules,
      receipts: [...data.receipts, receipt],
      automaticShoppingEntries: data.automaticShoppingEntries.filter((entry) => !restockedIds.has(entry.itemId)),
    })
  },

  updateAlias: (aliasId, patch) => {
    const data = get().data
    commit(set, { ...data, aliases: data.aliases.map((alias) => alias.id === aliasId ? { ...alias, ...patch } : alias) })
  },
  deleteAlias: (aliasId) => {
    const data = get().data
    commit(set, { ...data, aliases: data.aliases.filter((alias) => alias.id !== aliasId) })
  },
  deleteIgnoreRule: (ruleId) => {
    const data = get().data
    commit(set, { ...data, ignoreRules: data.ignoreRules.filter((rule) => rule.id !== ruleId) })
  },

  addShoppingEntry: (text, itemId = null) => {
    const data = get().data
    const clean = text.trim()
    if (!clean && !itemId) throw new Error('Enter an item or choose one from the library.')
    if (clean.length > 500) throw new Error('Shopping-list entries must be 500 characters or fewer.')
    if (itemId && !data.items.some((item) => item.id === itemId)) throw new Error('That item no longer exists.')
    if (itemId && data.manualShoppingEntries.some((entry) => entry.itemId === itemId)) return 'already-present'
    const entry: GroceryShoppingEntry = { id: id(), itemId, text: clean, checked: false }
    commit(set, { ...data, manualShoppingEntries: [...data.manualShoppingEntries, entry] })
    return 'added'
  },

  removeShoppingEntry: (entryId) => {
    const data = get().data
    commit(set, { ...data, manualShoppingEntries: data.manualShoppingEntries.filter((entry) => entry.id !== entryId) })
  },

  hideAutomaticEntry: (itemId) => {
    const data = get().data
    const entries = data.automaticShoppingEntries.map((entry) => entry.itemId === itemId ? { ...entry, hidden: true } : entry)
    commit(set, { ...data, automaticShoppingEntries: entries })
  },

  setShoppingChecked: (itemId, entryId, checked) => {
    const data = get().data
    commit(set, {
      ...data,
      automaticShoppingEntries: itemId
        ? data.automaticShoppingEntries.map((entry) => entry.itemId === itemId ? { ...entry, checked } : entry)
        : data.automaticShoppingEntries,
      manualShoppingEntries: entryId
        ? data.manualShoppingEntries.map((entry) => entry.id === entryId ? { ...entry, checked } : entry)
        : data.manualShoppingEntries,
    })
  },

  updateSettings: (patch) => {
    const data = get().data
    commit(set, { ...data, settings: { ...data.settings, ...patch } })
  },

  deleteReceipt: (receiptId, forgetAliases) => {
    const data = get().data
    const forgetLearned = <T extends { receiptIds: string[] }>(rows: T[]) => rows.flatMap((row) => {
      const learnedFromThisReceipt = row.receiptIds.includes(receiptId)
      const cleaned = { ...row, receiptIds: row.receiptIds.filter((id) => id !== receiptId) }
      return forgetAliases && learnedFromThisReceipt && cleaned.receiptIds.length === 0 ? [] : [cleaned]
    })
    const aliases = forgetLearned(data.aliases)
    const ignoreRules = forgetLearned(data.ignoreRules)
    const lots = data.lots.filter((lot) => lot.receiptId !== receiptId)
    const stillNeeded = new Set(lots.filter((lot) => lot.status === 'low' || lot.status === 'gone').map((lot) => lot.itemId))
    const automaticShoppingEntries = data.automaticShoppingEntries
      .filter((entry) => stillNeeded.has(entry.itemId))
      .map((entry) => ({ ...entry }))
    for (const itemId of stillNeeded) {
      if (!automaticShoppingEntries.some((entry) => entry.itemId === itemId)) {
        automaticShoppingEntries.push({ itemId, hidden: false, checked: false })
      }
    }
    commit(set, {
      ...data,
      receipts: data.receipts.filter((receipt) => receipt.id !== receiptId),
      lots,
      aliases,
      ignoreRules,
      automaticShoppingEntries,
    })
  },

  importReplace: (data) => {
    const saved = commit(set, data)
    set({ recovery: null })
    return saved
  },
  markExported: (at) => {
    const data = get().data
    const next = { ...data, settings: { ...data.settings, lastExportAt: at } }
    return commit(set, next)
  },
  reset: () => {
    try {
      localStorage.removeItem(GROCERY_STORAGE_KEY)
      localStorage.removeItem('deebadoo:grocery:corrupt-backup')
    } catch (error) {
      set({ saveError: true })
      throw new Error(`Could not clear grocery data: ${error instanceof Error ? error.message : 'browser storage error'}`)
    }
    const data = newGroceryData()
    const saved = saveGroceryData(data)
    set({ data, recovery: null, saveError: !saved })
    return saved
  },
}))

function buildItem(input: NewGroceryItem, locations: string[]): GroceryItem {
  const name = ensureItemName(input.name)
  if (!name) throw new Error('New items need a name.')
  validateItem(input, locations)
  return {
    ...input,
    id: id(),
    name,
    buyNote: input.buyNote?.trim() ?? '',
    checkNote: input.checkNote?.trim() ?? '',
    storeSection: input.storeSection?.trim() ?? '',
  }
}

function validateItem(input: NewGroceryItem, locations?: string[]) {
  if (!ensureItemName(input.name)) throw new Error('Enter an item name.')
  if (!input.category.trim() || !input.location.trim()) throw new Error('Choose a category and storage location.')
  if (locations && !locations.includes(input.location)) throw new Error('Choose a storage location from Settings.')
  if (ensureItemName(input.name).length > 120 || input.category.length > 80 || input.location.length > 80
    || (input.buyNote?.length ?? 0) > 500 || (input.checkNote?.length ?? 0) > 500
    || (input.storeSection?.length ?? 0) > 100) {
    throw new Error('Item names, notes, or category/location values exceed their supported length.')
  }
  if (input.lowBallDays !== null
    && (!Number.isInteger(input.lowBallDays) || input.lowBallDays < 0 || input.lowBallDays > 3650)) {
    throw new Error('Check-by days must be a whole number from 0 to 3650, or blank.')
  }
}

function updateLotStatus(
  set: (state: Partial<GroceryStore>) => void,
  data: GroceryData,
  lotId: string,
  status: LotStatus,
  otherPatch: Partial<Pick<GroceryLot, 'checkByDate' | 'note'>> = {},
) {
  const lot = data.lots.find((row) => row.id === lotId)
  if (!lot) return
  const lots = data.lots.map((row) => row.id === lotId ? { ...row, ...otherPatch, status } : row)
  const shouldShop = lots.some((row) => row.itemId === lot.itemId && (row.status === 'low' || row.status === 'gone'))
  const automaticShoppingEntries = data.automaticShoppingEntries.map((entry) => ({ ...entry }))
  const existing = automaticShoppingEntries.find((entry) => entry.itemId === lot.itemId)
  if (!shouldShop) {
    commit(set, {
      ...data,
      lots,
      automaticShoppingEntries: automaticShoppingEntries.filter((entry) => entry.itemId !== lot.itemId),
    })
    return
  }
  if (existing) {
    existing.hidden = false
    existing.checked = false
  } else {
    automaticShoppingEntries.push({ itemId: lot.itemId, hidden: false, checked: false })
  }
  commit(set, { ...data, lots, automaticShoppingEntries })
}

function upsertAlias(
  aliases: GroceryAlias[],
  ignoreRules: GroceryIgnoreRule[],
  store: string,
  rawText: string,
  itemId: string,
  receiptId: string,
) {
  const normalizedText = normalizeReceiptText(rawText)
  for (let index = ignoreRules.length - 1; index >= 0; index -= 1) {
    if (ignoreRules[index].store.toLocaleLowerCase() === store.toLocaleLowerCase()
      && ignoreRules[index].normalizedText === normalizedText) ignoreRules.splice(index, 1)
  }
  const existing = aliases.find((alias) => alias.store.toLocaleLowerCase() === store.toLocaleLowerCase()
    && alias.normalizedText === normalizedText)
  if (existing) {
    existing.itemId = itemId
    existing.rawExample = rawText
    if (!existing.receiptIds.includes(receiptId)) existing.receiptIds.push(receiptId)
  } else {
    aliases.push({ id: id(), store, normalizedText, rawExample: rawText, itemId, receiptIds: [receiptId] })
  }
}

function upsertIgnore(rules: GroceryIgnoreRule[], aliases: GroceryAlias[], store: string, rawText: string, receiptId: string) {
  const normalizedText = normalizeReceiptText(rawText)
  for (let index = aliases.length - 1; index >= 0; index -= 1) {
    if (aliases[index].store.toLocaleLowerCase() === store.toLocaleLowerCase()
      && aliases[index].normalizedText === normalizedText) aliases.splice(index, 1)
  }
  const existing = rules.find((rule) => rule.store.toLocaleLowerCase() === store.toLocaleLowerCase()
    && rule.normalizedText === normalizedText)
  if (existing) {
    existing.rawExample = rawText
    if (!existing.receiptIds.includes(receiptId)) existing.receiptIds.push(receiptId)
  } else {
    rules.push({ id: id(), store, normalizedText, rawExample: rawText, receiptIds: [receiptId] })
  }
}

function validateLearnedOutcome(
  learned: Map<string, string>,
  store: string,
  rawText: string,
  outcome: string,
) {
  const key = `${store.toLocaleLowerCase()}:${normalizeReceiptText(rawText)}`
  const previous = learned.get(key)
  if (previous && previous !== outcome) {
    throw new Error(`Receipt line "${rawText}" conflicts with another line having the same normalized text. Give both the same outcome, or skip one line.`)
  }
  learned.set(key, outcome)
}

