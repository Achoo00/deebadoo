import type { HabitData, Category, Tag, HabitCategoryMapping } from "./types"

export interface ValidationResult {
  isValid: boolean
  error?: string
  warnings?: string[]
}

export function validateHabitData(data: any): ValidationResult {
  const warnings: string[] = []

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

    // Validate date is not in the future
    const dateObj = new Date(date)
    const today = new Date()
    today.setHours(23, 59, 59, 999) // End of today
    if (dateObj > today) {
      warnings.push(`Future date detected: ${date}. This may cause calculation issues.`)
    }

    if (!Array.isArray(habits)) {
      return {
        isValid: false,
        error: `Invalid habits data for ${date}. Expected array of strings.`,
      }
    }

    // Validate habit names
    for (const habit of habits) {
      if (typeof habit !== "string") {
        return {
          isValid: false,
          error: `Invalid habit name in ${date}. Expected string, got ${typeof habit}.`,
        }
      }
      if (habit.trim().length === 0) {
        warnings.push(`Empty habit name found in ${date}.`)
      }
      if (habit.length > 100) {
        warnings.push(`Very long habit name in ${date}: "${habit.substring(0, 50)}...". Consider shortening.`)
      }
    }

    // Check for duplicate habits on same date
    const uniqueHabits = new Set(habits)
    if (uniqueHabits.size !== habits.length) {
      warnings.push(`Duplicate habits found in ${date}.`)
    }
  }

  // Check for reasonable data size
  const totalEntries = Object.keys(habitData).length
  if (totalEntries > 1000) {
    warnings.push(`Large dataset detected (${totalEntries} days). Performance may be affected.`)
  }

  return { isValid: true, warnings: warnings.length > 0 ? warnings : undefined }
}

export function validateCategory(category: Partial<Category>): ValidationResult {
  if (!category.name || typeof category.name !== "string") {
    return { isValid: false, error: "Category name is required and must be a string." }
  }

  if (category.name.trim().length === 0) {
    return { isValid: false, error: "Category name cannot be empty." }
  }

  if (category.name.length > 50) {
    return { isValid: false, error: "Category name must be 50 characters or less." }
  }

  if (category.color && !/^#[0-9A-Fa-f]{6}$/.test(category.color)) {
    return { isValid: false, error: "Category color must be a valid hex color (e.g., #FF0000)." }
  }

  return { isValid: true }
}

export function validateTag(tag: Partial<Tag>): ValidationResult {
  if (!tag.name || typeof tag.name !== "string") {
    return { isValid: false, error: "Tag name is required and must be a string." }
  }

  if (tag.name.trim().length === 0) {
    return { isValid: false, error: "Tag name cannot be empty." }
  }

  if (tag.name.length > 30) {
    return { isValid: false, error: "Tag name must be 30 characters or less." }
  }

  if (tag.color && !/^#[0-9A-Fa-f]{6}$/.test(tag.color)) {
    return { isValid: false, error: "Tag color must be a valid hex color (e.g., #FF0000)." }
  }

  return { isValid: true }
}

export function validateHabitMapping(mapping: Partial<HabitCategoryMapping>): ValidationResult {
  if (!mapping.habitName || typeof mapping.habitName !== "string") {
    return { isValid: false, error: "Habit name is required and must be a string." }
  }

  if (mapping.difficulty !== undefined) {
    if (typeof mapping.difficulty !== "number" || mapping.difficulty < 1 || mapping.difficulty > 10) {
      return { isValid: false, error: "Difficulty must be a number between 1 and 10." }
    }
  }

  if (mapping.baseXP !== undefined) {
    if (typeof mapping.baseXP !== "number" || mapping.baseXP < 1) {
      return { isValid: false, error: "Base XP must be a positive number." }
    }
  }

  return { isValid: true }
}

export function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>]/g, "")
}

export function validateFileSize(file: File, maxSizeMB = 10): ValidationResult {
  const maxSizeBytes = maxSizeMB * 1024 * 1024
  if (file.size > maxSizeBytes) {
    return {
      isValid: false,
      error: `File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds maximum allowed size (${maxSizeMB}MB).`,
    }
  }
  return { isValid: true }
}
