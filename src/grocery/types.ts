export type LotStatus = 'have' | 'low' | 'gone'
export type ReceiptOutcome = 'assigned' | 'created' | 'ignored' | 'skipped'

export interface GroceryItem {
  id: string
  name: string
  category: string
  location: string
  lowBallDays: number | null
  buyNote: string
  checkNote: string
  storeSection: string
}

export interface GroceryLot {
  id: string
  itemId: string
  receiptId: string | null
  store: string
  purchaseDate: string
  checkByDate: string | null
  status: LotStatus
  note: string
  quantityText: string
}

export interface GroceryReceiptLine {
  id: string
  rawText: string
  outcome: ReceiptOutcome
  itemId: string | null
}

export interface GroceryReceipt {
  id: string
  store: string
  purchaseDate: string
  processedAt: string
  rawText: string
  lines: GroceryReceiptLine[]
}

export interface GroceryAlias {
  id: string
  store: string
  normalizedText: string
  rawExample: string
  itemId: string
  receiptIds: string[]
}

export interface GroceryIgnoreRule {
  id: string
  store: string
  normalizedText: string
  rawExample: string
  receiptIds: string[]
}

export interface GroceryShoppingEntry {
  id: string
  itemId: string | null
  text: string
  checked: boolean
}

export interface GroceryAutomaticEntry {
  itemId: string
  hidden: boolean
  checked: boolean
}

export interface GrocerySettings {
  soonWindowDays: number
  locations: string[]
  lastExportAt: string | null
}

export interface GroceryData {
  schemaVersion: 1
  items: GroceryItem[]
  lots: GroceryLot[]
  receipts: GroceryReceipt[]
  aliases: GroceryAlias[]
  ignoreRules: GroceryIgnoreRule[]
  manualShoppingEntries: GroceryShoppingEntry[]
  automaticShoppingEntries: GroceryAutomaticEntry[]
  settings: GrocerySettings
}

export interface NewGroceryItem {
  name: string
  category: string
  location: string
  lowBallDays: number | null
  buyNote?: string
  checkNote?: string
  storeSection?: string
}

export const DEFAULT_LOCATIONS = ['Fridge', 'Freezer', 'Pantry', 'Other']

export const DEFAULT_GROCERY_SETTINGS: GrocerySettings = {
  soonWindowDays: 2,
  locations: DEFAULT_LOCATIONS,
  lastExportAt: null,
}

export const GROCERY_CATEGORIES = [
  'Fresh meat / poultry / fish',
  'Milk',
  'Other dairy and deli',
  'Eggs',
  'Bread / bakery',
  'Fresh produce',
  'Frozen items',
  'Pantry / dry / canned',
  'Household / non-food',
  'Other',
]

export function newGroceryData(): GroceryData {
  return {
    schemaVersion: 1,
    items: [],
    lots: [],
    receipts: [],
    aliases: [],
    ignoreRules: [],
    manualShoppingEntries: [],
    automaticShoppingEntries: [],
    settings: {
      ...DEFAULT_GROCERY_SETTINGS,
      locations: [...DEFAULT_GROCERY_SETTINGS.locations],
    },
  }
}
