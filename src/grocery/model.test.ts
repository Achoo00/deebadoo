import { describe, expect, it } from 'vitest'
import { addDateDays, checkByDate, checkFlag, isValidDateKey, normalizeReceiptText, receiptQuantityText, suggestedItemDefaults } from './model'
import type { GroceryLot } from './types'

describe('grocery date and receipt helpers', () => {
  it('computes check-by dates as calendar days, including month and year boundaries', () => {
    expect(addDateDays('2026-12-30', 5)).toBe('2027-01-04')
    expect(checkByDate('2026-04-30', 0)).toBe('2026-04-30')
    expect(checkByDate('2026-04-30', null)).toBeNull()
    expect(isValidDateKey('2026-02-29')).toBe(false)
    expect(isValidDateKey('2028-02-29')).toBe(true)
  })

  it('flags check dates without describing food as expired', () => {
    const lot: GroceryLot = {
      id: 'lot',
      itemId: 'item',
      receiptId: null,
      store: '',
      purchaseDate: '2026-01-01',
      checkByDate: '2026-04-10',
      status: 'have',
      note: '',
      quantityText: '',
    }
    expect(checkFlag(lot, '2026-04-11', 2)).toBe('overdue')
    expect(checkFlag(lot, '2026-04-08', 2)).toBe('soon')
    expect(checkFlag({ ...lot, status: 'gone' }, '2026-04-11', 2)).toBeNull()
  })

  it('normalizes punctuation and spacing without fuzzy matching', () => {
    expect(normalizeReceiptText('  MILK  2%-4L ')).toBe('milk 2 4l')
    expect(normalizeReceiptText('MILK 2 4L')).toBe('milk 2 4l')
    expect(normalizeReceiptText('Milk 2 4L Extra')).not.toBe(normalizeReceiptText('Milk 2 4L'))
  })

  it('keeps printed quantity text without treating it as quantity tracking', () => {
    expect(receiptQuantityText('2 x MILK 4L $6.99')).toBe('2 x')
    expect(receiptQuantityText('0.5 lb APPLES $1.20')).toBe('0.5 lb')
    expect(receiptQuantityText('BANANAS $2.50')).toBe('')
  })

  it('offers conservative category defaults and no check-by for household products', () => {
    expect(suggestedItemDefaults('2% MILK').lowBallDays).toBe(5)
    expect(suggestedItemDefaults('frozen peas').lowBallDays).toBe(90)
    expect(suggestedItemDefaults('dish soap').lowBallDays).toBeNull()
    expect(suggestedItemDefaults('unrecognized grocery line').lowBallDays).toBeNull()
  })
})
