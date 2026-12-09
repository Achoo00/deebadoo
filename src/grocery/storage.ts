import { z } from 'zod'
import { newGroceryData } from './types'
import type { GroceryData } from './types'
import { isValidDateKey, normalizeReceiptText } from './model'

export const GROCERY_STORAGE_KEY = 'deebadoo:grocery:v1:data'
const CORRUPT_BACKUP_KEY = 'deebadoo:grocery:corrupt-backup'

const itemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(120),
  category: z.string().min(1).max(80),
  location: z.string().min(1).max(80),
  lowBallDays: z.number().int().min(0).max(3650).nullable(),
  buyNote: z.string().max(500),
  checkNote: z.string().max(500),
  storeSection: z.string().max(100),
})
const lotSchema = z.object({
  id: z.string().min(1),
  itemId: z.string().min(1),
  receiptId: z.string().nullable(),
  store: z.string().max(120),
  purchaseDate: z.string().refine(isValidDateKey),
  checkByDate: z.string().refine(isValidDateKey).nullable(),
  status: z.enum(['have', 'low', 'gone']),
  note: z.string().max(500),
  quantityText: z.string().max(120),
})
const receiptSchema = z.object({
  id: z.string().min(1),
  store: z.string().max(120),
  purchaseDate: z.string().refine(isValidDateKey),
  processedAt: z.string(),
  rawText: z.string().max(100_000),
  lines: z.array(z.object({
    id: z.string().min(1),
    rawText: z.string().max(1000),
    outcome: z.enum(['assigned', 'created', 'ignored', 'skipped']),
    itemId: z.string().nullable(),
  })).max(2000),
})
const aliasSchema = z.object({
  id: z.string().min(1),
  store: z.string().max(120),
  normalizedText: z.string().min(1).max(200),
  rawExample: z.string().max(1000),
  itemId: z.string().min(1),
  receiptIds: z.array(z.string()),
})
const ignoreSchema = z.object({
  id: z.string().min(1),
  store: z.string().max(120),
  normalizedText: z.string().min(1).max(200),
  rawExample: z.string().max(1000),
  receiptIds: z.array(z.string()),
})
const groceryDataSchema = z.object({
  schemaVersion: z.literal(1),
  items: z.array(itemSchema).max(10_000),
  lots: z.array(lotSchema).max(50_000),
  receipts: z.array(receiptSchema).max(10_000),
  aliases: z.array(aliasSchema).max(50_000),
  ignoreRules: z.array(ignoreSchema).max(50_000),
  manualShoppingEntries: z.array(z.object({
    id: z.string().min(1),
    itemId: z.string().nullable(),
    text: z.string().max(500),
    checked: z.boolean(),
  })).max(10_000),
  automaticShoppingEntries: z.array(z.object({
    itemId: z.string().min(1),
    hidden: z.boolean(),
    checked: z.boolean(),
  })).max(10_000),
  settings: z.object({
    soonWindowDays: z.number().int().min(0).max(365),
    locations: z.array(z.string().min(1).max(80)).min(1).max(100),
    lastExportAt: z.string().nullable(),
  }),
})

export interface GroceryLoadResult {
  data: GroceryData
  recovery: { raw: string; message: string } | null
}

export function parseGroceryData(text: string): GroceryData {
  if (text.length > 10 * 1024 * 1024) throw new Error('File is larger than 10 MB.')
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    throw new Error('File is not valid JSON.')
  }
  const result = groceryDataSchema.safeParse(parsed)
  if (!result.success) throw new Error(`Invalid grocery backup: ${result.error.issues[0]?.message ?? 'unknown format'}`)

  const data: GroceryData = result.data
  const itemIds = new Set(data.items.map((item) => item.id))
  const receiptIds = new Set(data.receipts.map((receipt) => receipt.id))
  const unique = (values: string[]) => new Set(values).size === values.length
  const aliasKeys = data.aliases.map((alias) => `${alias.store.toLocaleLowerCase()}:${alias.normalizedText}`)
  const ignoreKeys = data.ignoreRules.map((rule) => `${rule.store.toLocaleLowerCase()}:${rule.normalizedText}`)
  const manualItemIds = data.manualShoppingEntries.flatMap((entry) => entry.itemId ? [entry.itemId] : [])
  if (!unique(data.items.map((item) => item.id))
    || !unique(data.lots.map((lot) => lot.id))
    || !unique(data.receipts.map((receipt) => receipt.id))
    || !unique(data.aliases.map((alias) => alias.id))
    || !unique(data.ignoreRules.map((rule) => rule.id))
    || !unique(data.manualShoppingEntries.map((entry) => entry.id))
    || !unique(data.automaticShoppingEntries.map((entry) => entry.itemId))
    || !unique(manualItemIds)
    || !unique(aliasKeys)
    || !unique(ignoreKeys)
    || aliasKeys.some((key) => ignoreKeys.includes(key))) {
    throw new Error('Invalid grocery backup: duplicate or conflicting records.')
  }
  if (data.lots.some((lot) => !itemIds.has(lot.itemId) || (lot.receiptId !== null && !receiptIds.has(lot.receiptId)))
    || data.aliases.some((alias) => !itemIds.has(alias.itemId))
    || data.receipts.some((receipt) => receipt.lines.some((line) =>
      (line.itemId !== null && !itemIds.has(line.itemId))
      || (['assigned', 'created'].includes(line.outcome) !== (line.itemId !== null)),
    ))
    || data.aliases.some((alias) => alias.receiptIds.some((receiptId) => !receiptIds.has(receiptId)))
    || data.ignoreRules.some((rule) => rule.receiptIds.some((receiptId) => !receiptIds.has(receiptId)))
    || data.automaticShoppingEntries.some((entry) => !itemIds.has(entry.itemId))) {
    throw new Error('Invalid grocery backup: one or more records refer to a missing item.')
  }
  if (data.manualShoppingEntries.some((entry) => entry.itemId !== null && !itemIds.has(entry.itemId))) {
    throw new Error('Invalid grocery backup: a shopping entry refers to a missing item.')
  }
  if (data.items.some((item) => !data.settings.locations.includes(item.location))) {
    throw new Error('Invalid grocery backup: an item refers to a missing storage location.')
  }
  if (data.aliases.some((alias) => normalizeReceiptText(alias.rawExample) !== alias.normalizedText)
    || data.ignoreRules.some((rule) => normalizeReceiptText(rule.rawExample) !== rule.normalizedText)) {
    throw new Error('Invalid grocery backup: a receipt alias does not match its normalized text.')
  }
  if (data.receipts.some((receipt) => new Set(receipt.lines.map((line) => line.id)).size !== receipt.lines.length)) {
    throw new Error('Invalid grocery backup: a receipt contains duplicate line IDs.')
  }
  return data
}

export function loadGroceryData(storage: Storage = localStorage): GroceryLoadResult {
  let raw: string | null
  try {
    raw = storage.getItem(GROCERY_STORAGE_KEY)
  } catch (error) {
    return {
      data: newGroceryData(),
      recovery: { raw: '', message: `Could not read grocery data from this browser: ${messageOf(error)}` },
    }
  }
  if (raw === null) return { data: newGroceryData(), recovery: null }

  try {
    return { data: parseGroceryData(raw), recovery: null }
  } catch (error) {
    try { storage.setItem(CORRUPT_BACKUP_KEY, raw) } catch { /* recovery still offers the in-memory raw value */ }
    return {
      data: newGroceryData(),
      recovery: { raw, message: messageOf(error) },
    }
  }
}

export function saveGroceryData(data: GroceryData, storage: Storage = localStorage): boolean {
  try {
    storage.setItem(GROCERY_STORAGE_KEY, JSON.stringify(data))
    return true
  } catch {
    return false
  }
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected storage error.'
}
