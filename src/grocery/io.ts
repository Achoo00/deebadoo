import { z } from 'zod'
import { parseGroceryData } from './storage'
import type { GroceryData } from './types'

export interface GroceryExportFile {
  format: 'deebadoo-grocery-export'
  version: '1.0'
  exportedAt: string
  data: GroceryData
}

const exportSchema = z.object({
  format: z.literal('deebadoo-grocery-export'),
  version: z.literal('1.0'),
  exportedAt: z.string(),
  data: z.unknown(),
})

export function buildGroceryExport(data: GroceryData, exportedAt = new Date().toISOString()): GroceryExportFile {
  return { format: 'deebadoo-grocery-export', version: '1.0', exportedAt, data }
}

export function parseGroceryImport(text: string): GroceryExportFile {
  if (text.length > 10 * 1024 * 1024) throw new Error('File is larger than 10 MB.')
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    throw new Error('File is not valid JSON.')
  }
  const parsed = exportSchema.safeParse(raw)
  if (!parsed.success) throw new Error('This is not a Deebadoo Grocery export file.')
  return { ...parsed.data, data: parseGroceryData(JSON.stringify(parsed.data.data)) }
}

export function exportGroceryFilename(at = new Date()): string {
  const date = `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`
  return `deebadoo-grocery-export-${date}.json`
}

export function downloadGroceryExport(data: GroceryData, now = new Date()): string {
  const file = buildGroceryExport(data, now.toISOString())
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  const filename = exportGroceryFilename(now)
  anchor.href = url
  anchor.download = filename
  anchor.click()
  URL.revokeObjectURL(url)
  return filename
}

export function downloadRecoveryBackup(raw: string): void {
  const blob = new Blob([raw], { type: 'application/octet-stream' })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = `deebadoo-grocery-recovery-${Date.now()}.txt`
  anchor.click()
  URL.revokeObjectURL(url)
}
