import type { HabitData } from "./types"

export interface ValidationResult {
  isValid: boolean
  error?: string
}

export function validateHabitData(data: any): ValidationResult {
  if (!data.habitData || typeof data.habitData !== "object") {
    return {
      isValid: false,
      error: 'Invalid JSON structure. Expected "habitData" object.',
    }
  }

  const habitData: HabitData = data.habitData

  // Validate date format and habit arrays
  for (const [date, habits] of Object.entries(habitData)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      return {
        isValid: false,
        error: `Invalid date format: ${date}. Expected YYYY-MM-DD.`,
      }
    }
    if (!Array.isArray(habits)) {
      return {
        isValid: false,
        error: `Invalid habits data for ${date}. Expected array of strings.`,
      }
    }
  }

  return { isValid: true }
}
