import { describe, expect, it } from 'vitest'
import { buildGroceryExport, parseGroceryImport } from './io'
import { parseGroceryData } from './storage'
import { newGroceryData } from './types'

describe('grocery backup format', () => {
  it('round-trips an isolated versioned export', () => {
    const data = newGroceryData()
    const file = buildGroceryExport(data, '2026-12-08T12:00:00.000Z')
    const parsed = parseGroceryImport(JSON.stringify(file))
    expect(parsed.format).toBe('deebadoo-grocery-export')
    expect(parsed.data).toEqual(data)
  })

  it('rejects invalid data and broken item references before replacement', () => {
    const data = newGroceryData()
    const invalid = { ...data, lots: [{ id: 'lot', itemId: 'missing', receiptId: null, store: '', purchaseDate: '2026-01-01', checkByDate: null, status: 'have', note: '', quantityText: '' }] }
    expect(() => parseGroceryData(JSON.stringify(invalid))).toThrow(/missing item/)
    expect(() => parseGroceryImport(JSON.stringify({ format: 'deebadoo-export', version: '3.0', data }))).toThrow(/not a Deebadoo Grocery export/)
  })
})
