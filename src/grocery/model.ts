import type {
  GroceryData,
  GroceryItem,
  GroceryLot,
  GroceryReceiptLine,
  NewGroceryItem,
} from './types'
import { GROCERY_CATEGORIES } from './types'

export function localDateKey(date = new Date()): string {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isValidDateKey(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

export function addDateDays(date: string, days: number): string {
  const [year, month, day] = date.split('-').map(Number)
  const result = new Date(Date.UTC(year, month - 1, day + days))
  return `${result.getUTCFullYear()}-${String(result.getUTCMonth() + 1).padStart(2, '0')}-${String(result.getUTCDate()).padStart(2, '0')}`
}

export function checkByDate(purchaseDate: string, lowBallDays: number | null): string | null {
  return lowBallDays === null ? null : addDateDays(purchaseDate, lowBallDays)
}

export function checkFlag(
  lot: GroceryLot,
  today: string,
  soonWindowDays: number,
): 'overdue' | 'soon' | null {
  if (lot.status === 'gone' || !lot.checkByDate) return null
  if (lot.checkByDate < today) return 'overdue'
  if (lot.checkByDate <= addDateDays(today, soonWindowDays)) return 'soon'
  return null
}

export function normalizeReceiptText(text: string): string {
  return text.toLocaleLowerCase().trim().replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ')
}

export function suggestedItemDefaults(text: string): Omit<NewGroceryItem, 'name'> {
  const value = text.toLocaleLowerCase()
  let category = 'Other'
  let location = 'Other'
  let lowBallDays: number | null = null

  if (/\b(chicken|beef|pork|meat|fish|salmon|turkey|poultry)\b/.test(value)) {
    category = GROCERY_CATEGORIES[0]; location = 'Fridge'; lowBallDays = 2
  } else if (/\b(milk)\b/.test(value)) {
    category = GROCERY_CATEGORIES[1]; location = 'Fridge'; lowBallDays = 5
  } else if (/\b(cheese|yogurt|yoghurt|dairy|deli|cream|butter)\b/.test(value)) {
    category = GROCERY_CATEGORIES[2]; location = 'Fridge'; lowBallDays = 7
  } else if (/\b(egg|eggs)\b/.test(value)) {
    category = GROCERY_CATEGORIES[3]; location = 'Fridge'; lowBallDays = 14
  } else if (/\b(bread|bagel|bun|bakery|rolls?)\b/.test(value)) {
    category = GROCERY_CATEGORIES[4]; location = 'Pantry'; lowBallDays = 4
  } else if (/\b(apple|banana|berry|berries|lettuce|produce|tomato|potato|onion|carrot|fruit|vegetable)\b/.test(value)) {
    category = GROCERY_CATEGORIES[5]; location = 'Fridge'; lowBallDays = 5
  } else if (/\b(frozen)\b/.test(value)) {
    category = GROCERY_CATEGORIES[6]; location = 'Freezer'; lowBallDays = 90
  } else if (/\b(canned|rice|pasta|beans|flour|sugar|cereal|pantry)\b/.test(value)) {
    category = GROCERY_CATEGORIES[7]; location = 'Pantry'; lowBallDays = 180
  } else if (/\b(soap|detergent|paper|cleaner|household|bag fee|deposit)\b/.test(value)) {
    category = GROCERY_CATEGORIES[8]; location = 'Other'; lowBallDays = null
  }

  return {
    category,
    location,
    lowBallDays,
    buyNote: '',
    checkNote: lowBallDays === null ? '' : 'Check the actual package.',
    storeSection: '',
  }
}

export function createLot(
  item: GroceryItem,
  input: Omit<GroceryLot, 'id' | 'itemId' | 'checkByDate' | 'status'>,
  id: string,
): GroceryLot {
  return {
    ...input,
    id,
    itemId: item.id,
    checkByDate: checkByDate(input.purchaseDate, item.lowBallDays),
    status: 'have',
  }
}

export function oldestActiveLot(data: GroceryData, itemId: string): GroceryLot | undefined {
  return data.lots
    .filter((lot) => lot.itemId === itemId && lot.status !== 'gone')
    .sort((a, b) => a.purchaseDate.localeCompare(b.purchaseDate) || a.id.localeCompare(b.id))[0]
}

export function inventoryRows(data: GroceryData, today = localDateKey()) {
  return data.lots
    .filter((lot) => lot.status !== 'gone')
    .map((lot) => ({
      lot,
      item: data.items.find((item) => item.id === lot.itemId),
      flag: checkFlag(lot, today, data.settings.soonWindowDays),
    }))
    .filter((row): row is typeof row & { item: GroceryItem } => Boolean(row.item))
    .sort((a, b) =>
      Number(b.flag === 'overdue') - Number(a.flag === 'overdue')
      || Number(b.flag === 'soon') - Number(a.flag === 'soon')
      || (a.lot.checkByDate ?? '9999-99-99').localeCompare(b.lot.checkByDate ?? '9999-99-99')
      || a.item.name.localeCompare(b.item.name),
    )
}

export function receiptLinesFromText(text: string): string[] {
  return text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean)
}

export function receiptQuantityText(line: string): string {
  const match = line.match(/^\s*((?:\d+(?:\.\d+)?\s*(?:x|@)\s*)|(?:\d+(?:\.\d+)?\s*(?:lbs?|kg|g|oz)\s*)|(?:\d+(?:\.\d+)?\s+))(.+)$/i)
  return match?.[1].trim() ?? ''
}

export function ensureItemName(name: string): string {
  return name.trim().replace(/\s+/g, ' ')
}

export function receiptOutcomesComplete(lines: GroceryReceiptLine[]): boolean {
  return lines.every((line) => line.outcome === 'assigned'
    || line.outcome === 'created'
    || line.outcome === 'ignored'
    || line.outcome === 'skipped')
}
