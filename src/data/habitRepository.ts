import { storage } from "./localStorage"
import { HabitDataSchema, CategorySchema, TagSchema, HabitCategoryMappingSchema } from "../types/habit.schema"
import type { HabitData, Category, Tag, HabitCategoryMapping, HabitNote } from "../types"

const STORAGE_KEYS = {
  HABIT_DATA: "habit-tracker-data",
  CATEGORIES: "categories",
  TAGS: "tags",
  MAPPINGS: "habit-mappings",
  FILE_NAME: "habit-tracker-filename",
  NOTES: "habit-tracker-notes",
} as const

export const habitRepository = {
  getAll(): HabitData {
    const data = storage.get<HabitData>(STORAGE_KEYS.HABIT_DATA)
    if (!data) return {}

    // Validate with Zod schema
    const result = HabitDataSchema.safeParse(data)
    return result.success ? result.data : {}
  },

  save(data: HabitData): void {
    const result = HabitDataSchema.safeParse(data)
    if (!result.success) {
      throw new Error(`Invalid habit data: ${result.error.message}`)
    }
    storage.set(STORAGE_KEYS.HABIT_DATA, data)
  },

  addCompletion(prevData: HabitData, habitName: string, date: string): HabitData {
    const newData = { ...prevData }
    if (!newData[date]) {
      newData[date] = []
    }
    if (!newData[date].includes(habitName)) {
      newData[date] = [...newData[date], habitName]
    }
    this.save(newData)
    return newData
  },

  removeCompletion(prevData: HabitData, habitName: string, date: string): HabitData {
    const newData = { ...prevData }
    if (newData[date]) {
      newData[date] = newData[date].filter((name) => name !== habitName)
      if (newData[date].length === 0) {
        delete newData[date]
      }
    }
    this.save(newData)
    return newData
  },

  bulkComplete(prevData: HabitData, habitNames: string[], date: string): HabitData {
    const newData = { ...prevData }
    if (!newData[date]) {
      newData[date] = []
    }

    habitNames.forEach((habitName) => {
      if (!newData[date].includes(habitName)) {
        newData[date].push(habitName)
      }
    })

    this.save(newData)
    return newData
  },

  getCategories(): Category[] {
    const categories = storage.get<Category[]>(STORAGE_KEYS.CATEGORIES)
    if (!categories) return []

    const result = CategorySchema.array().safeParse(categories)
    if (!result.success) {
      console.error("[habitRepository] Validation failed for categories:", result.error)
      return categories.filter(c => CategorySchema.safeParse(c).success)
    }
    return result.data
  },

  saveCategories(categories: Category[]): void {
    const result = CategorySchema.array().safeParse(categories)
    if (!result.success) {
      console.error("[habitRepository] Validation failed during save categories:", result.error)
      const validCategories = categories.filter(c => CategorySchema.safeParse(c).success)
      storage.set(STORAGE_KEYS.CATEGORIES, validCategories)
      return
    }
    storage.set(STORAGE_KEYS.CATEGORIES, categories)
  },

  getTags(): Tag[] {
    const tags = storage.get<Tag[]>(STORAGE_KEYS.TAGS)
    if (!tags) return []

    const result = TagSchema.array().safeParse(tags)
    if (!result.success) {
      console.error("[habitRepository] Validation failed for tags:", result.error)
      return tags.filter(t => TagSchema.safeParse(t).success)
    }
    return result.data
  },

  saveTags(tags: Tag[]): void {
    const result = TagSchema.array().safeParse(tags)
    if (!result.success) {
      console.error("[habitRepository] Validation failed during save tags:", result.error)
      const validTags = tags.filter(t => TagSchema.safeParse(t).success)
      storage.set(STORAGE_KEYS.TAGS, validTags)
      return
    }
    storage.set(STORAGE_KEYS.TAGS, tags)
  },

  getMappings(): HabitCategoryMapping[] {
    const mappings = storage.get<HabitCategoryMapping[]>(STORAGE_KEYS.MAPPINGS)
    if (!mappings) return []

    const result = HabitCategoryMappingSchema.array().safeParse(mappings)
    if (!result.success) {
      console.error("[habitRepository] Validation failed for mappings:", result.error)
      // Try to salvage valid mappings
      const validMappings = mappings.filter(m => {
        const singleResult = HabitCategoryMappingSchema.safeParse(m)
        if (!singleResult.success) {
          console.warn("[habitRepository] Invalid mapping found and skipped:", m, singleResult.error)
        }
        return singleResult.success
      })
      return validMappings
    }
    return result.data
  },

  saveMappings(mappings: HabitCategoryMapping[]): void {
    const result = HabitCategoryMappingSchema.array().safeParse(mappings)
    if (!result.success) {
      console.error("[habitRepository] Validation failed during save:", result.error)
      // Filter and save only valid mappings
      const validMappings = mappings.filter(m => {
        const singleResult = HabitCategoryMappingSchema.safeParse(m)
        return singleResult.success
      })
      storage.set(STORAGE_KEYS.MAPPINGS, validMappings)
      return
    }
    storage.set(STORAGE_KEYS.MAPPINGS, mappings)
  },

  getFileName(): string | null {
    return storage.get<string>(STORAGE_KEYS.FILE_NAME)
  },

  saveFileName(fileName: string): void {
    storage.set(STORAGE_KEYS.FILE_NAME, fileName)
  },

  clear(): void {
    storage.remove(STORAGE_KEYS.HABIT_DATA)
    storage.remove(STORAGE_KEYS.FILE_NAME)
  },

  getNotes(): HabitNote[] {
    const notes = storage.get<HabitNote[]>(STORAGE_KEYS.NOTES)
    if (!notes) return []
    return notes
  },

  saveNotes(notes: HabitNote[]): void {
    storage.set(STORAGE_KEYS.NOTES, notes)
  },

  clearAll(): void {
    storage.clear()
  },
}
