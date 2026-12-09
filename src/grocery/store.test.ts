import { beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { loadGroceryData } from './storage'
import { newGroceryData } from './types'
import type { NewGroceryItem } from './types'

function memoryStorage(): Storage {
  const values = new Map<string, string>()
  return {
    get length() { return values.size },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => { values.delete(key) },
    setItem: (key, value) => { values.set(key, String(value)) },
  }
}

const milk: NewGroceryItem = {
  name: 'Milk, 2%, 4L',
  category: 'Milk',
  location: 'Fridge',
  lowBallDays: 5,
  buyNote: 'Buy the 4L jug',
  checkNote: 'Check the package.',
}

let store: typeof import('./store').useGroceryStore

beforeAll(async () => {
  vi.stubGlobal('localStorage', memoryStorage())
  store = (await import('./store')).useGroceryStore
})

beforeEach(() => {
  localStorage.clear()
  store.setState({ data: newGroceryData(), recovery: null, saveError: false })
})

describe('grocery state transitions', () => {
  it('learns assigned and ignored receipt lines, skips without learning, and creates one lot per line', () => {
    store.getState().addReceipt({
      store: 'Market',
      purchaseDate: '2026-12-01',
      rawText: 'MILK 2% 4L\nLOYALTY DISCOUNT\nUNREADABLE',
      lines: [
        { id: '1', rawText: 'MILK 2% 4L', outcome: 'created', itemId: null, newItem: milk },
        { id: '2', rawText: 'LOYALTY DISCOUNT', outcome: 'ignored', itemId: null },
        { id: '3', rawText: 'UNREADABLE', outcome: 'skipped', itemId: null },
      ],
    })

    const { data } = store.getState()
    expect(data.items).toHaveLength(1)
    expect(data.lots).toHaveLength(1)
    expect(data.lots[0].checkByDate).toBe('2026-12-06')
    expect(data.receipts[0].lines[0].itemId).toBe(data.items[0].id)
    expect(data.aliases).toHaveLength(1)
    expect(data.ignoreRules).toHaveLength(1)
    expect(data.receipts[0].lines[2].outcome).toBe('skipped')
  })

  it('updates only the oldest active lot and clears the automatic entry on restock', () => {
    const itemId = store.getState().addItem(milk)
    store.getState().addLot(itemId, { store: 'A', purchaseDate: '2026-12-01', note: '', quantityText: '' })
    store.getState().addLot(itemId, { store: 'A', purchaseDate: '2026-12-04', note: '', quantityText: '' })
    const [oldest, newer] = store.getState().data.lots

    store.getState().markOldestLot(itemId, 'gone')
    expect(store.getState().data.lots.find((lot) => lot.id === oldest.id)?.status).toBe('gone')
    expect(store.getState().data.lots.find((lot) => lot.id === newer.id)?.status).toBe('have')
    expect(store.getState().data.automaticShoppingEntries).toEqual([{ itemId, hidden: false, checked: false }])

    store.getState().addReceipt({
      store: 'A',
      purchaseDate: '2026-12-08',
      rawText: 'MILK',
      lines: [{ id: 'r1', rawText: 'MILK', outcome: 'assigned', itemId }],
    })
    expect(store.getState().data.automaticShoppingEntries).toHaveLength(0)
    expect(store.getState().data.lots).toHaveLength(3)
  })

  it('hides an automatic entry without changing lot status, then restores it on a new low action', () => {
    const itemId = store.getState().addItem(milk)
    store.getState().addLot(itemId, { store: '', purchaseDate: '2026-12-01', note: '', quantityText: '' })
    store.getState().markOldestLot(itemId, 'low')
    store.getState().hideAutomaticEntry(itemId)
    expect(store.getState().data.lots[0].status).toBe('low')
    expect(store.getState().data.automaticShoppingEntries[0].hidden).toBe(true)
    store.getState().markOldestLot(itemId, 'low')
    expect(store.getState().data.automaticShoppingEntries[0].hidden).toBe(false)
  })

  it('creates an item and its manual purchase together without rewriting older check-by dates', () => {
    const itemId = store.getState().addItem(milk)
    store.getState().addLot(itemId, { store: '', purchaseDate: '2026-12-01', note: '', quantityText: '' })
    store.getState().updateItem(itemId, { lowBallDays: 10 })
    const createdId = store.getState().addPurchase({
      newItem: { ...milk, name: 'Frozen peas', category: 'Frozen items', location: 'Freezer', lowBallDays: 90 },
      lot: { store: '', purchaseDate: '2026-12-08', note: '', quantityText: '' },
    })
    expect(store.getState().data.items.map((item) => item.id)).toContain(createdId)
    expect(store.getState().data.lots[0].checkByDate).toBe('2026-12-06')
    expect(store.getState().data.lots[1].checkByDate).toBe('2027-03-08')
  })

  it('deletes only receipt-created records and can forget rules learned solely from that receipt', () => {
    store.getState().addReceipt({
      store: 'Market',
      purchaseDate: '2026-12-01',
      rawText: 'MILK\nDISCOUNT',
      lines: [
        { id: 'a', rawText: 'MILK', outcome: 'created', itemId: null, newItem: milk },
        { id: 'b', rawText: 'DISCOUNT', outcome: 'ignored', itemId: null },
      ],
    })
    const receiptId = store.getState().data.receipts[0].id
    store.getState().deleteReceipt(receiptId, true)
    expect(store.getState().data.receipts).toHaveLength(0)
    expect(store.getState().data.lots).toHaveLength(0)
    expect(store.getState().data.items).toHaveLength(1)
    expect(store.getState().data.aliases).toHaveLength(0)
    expect(store.getState().data.ignoreRules).toHaveLength(0)
  })

  it('does not save conflicting learned outcomes for identical store receipt text', () => {
    const firstItemId = store.getState().addItem(milk)
    const secondItemId = store.getState().addItem({ ...milk, name: 'Different milk' })
    store.getState().addReceipt({
      store: 'Market',
      purchaseDate: '2026-11-30',
      rawText: 'MILK 2L',
      lines: [{ id: 'existing', rawText: 'MILK 2L', outcome: 'assigned', itemId: firstItemId }],
    })
    const previousData = store.getState().data
    const previousAlias = previousData.aliases[0]
    expect(() => store.getState().addReceipt({
      store: 'Market',
      purchaseDate: '2026-12-01',
      rawText: 'MILK-2L\nMILK 2L',
      lines: [
        { id: 'a', rawText: 'MILK-2L', outcome: 'assigned', itemId: secondItemId },
        { id: 'b', rawText: 'MILK 2L', outcome: 'assigned', itemId: firstItemId },
      ],
    })).toThrow(/conflicts with another line/)
    expect(store.getState().data).toBe(previousData)
    expect(store.getState().data.aliases[0]).toBe(previousAlias)
    expect(store.getState().data.aliases[0].itemId).toBe(firstItemId)
    expect(store.getState().data.receipts).toHaveLength(1)
    expect(store.getState().data.lots).toHaveLength(1)
  })

  it('keeps Deebadoo storage untouched when Grocery is reset', () => {
    localStorage.setItem('habit-tracker:v3:data', 'deebadoo-state')
    store.getState().addItem(milk)
    store.getState().reset()
    expect(localStorage.getItem('habit-tracker:v3:data')).toBe('deebadoo-state')
    expect(store.getState().data.items).toHaveLength(0)
  })

  it('prevents duplicate linked manual shopping entries', () => {
    const itemId = store.getState().addItem(milk)
    expect(store.getState().addShoppingEntry('', itemId)).toBe('added')
    expect(store.getState().addShoppingEntry('', itemId)).toBe('already-present')
    expect(store.getState().data.manualShoppingEntries).toHaveLength(1)
  })

  it('persists grocery changes in its own browser storage key', () => {
    store.getState().addItem(milk)
    const saved = loadGroceryData()
    expect(saved.recovery).toBeNull()
    expect(saved.data.items).toHaveLength(1)
    expect(localStorage.getItem('deebadoo:grocery:v1:data')).not.toBeNull()
  })
})
