"use client"

import { useState, useCallback, useEffect } from "react"
import { DEFAULT_CATEGORIES, DEFAULT_TAGS } from "@/lib/default-categories"
import { PREDEFINED_TAGS } from "@/lib/types"
import type { Category, Tag, HabitCategoryMapping, FilterOptions } from "@/lib/types"

const STORAGE_KEYS = {
  CATEGORIES: "habit-tracker-categories",
  TAGS: "habit-tracker-tags",
  HABIT_MAPPINGS: "habit-tracker-habit-mappings",
}

const saveToLocalStorage = (key: string, data: any) => {
  try {
    localStorage.setItem(key, JSON.stringify(data))
  } catch (error) {
    console.error("Failed to save to localStorage:", error)
  }
}

const loadFromLocalStorage = (key: string) => {
  try {
    const item = localStorage.getItem(key)
    return item ? JSON.parse(item) : null
  } catch (error) {
    console.error("Failed to load from localStorage:", error)
    return null
  }
}

export function useCategories() {
  const [categories, setCategories] = useState<Category[]>(DEFAULT_CATEGORIES)
  const [tags, setTags] = useState<Tag[]>(DEFAULT_TAGS)
  const [habitMappings, setHabitMappings] = useState<HabitCategoryMapping[]>([])
  const [filters, setFilters] = useState<FilterOptions>({
    categoryIds: [],
    tagIds: [],
    difficultyRange: [1, 10],
    completionRateRange: [0, 100],
  })

  useEffect(() => {
    const savedCategories = loadFromLocalStorage(STORAGE_KEYS.CATEGORIES)
    const savedTags = loadFromLocalStorage(STORAGE_KEYS.TAGS)
    const savedHabitMappings = loadFromLocalStorage(STORAGE_KEYS.HABIT_MAPPINGS)

    if (savedCategories) {
      setCategories(savedCategories)
    }

    if (savedTags) {
      setTags(savedTags)
    } else {
      // Initialize with default tags if none saved
      setTags(DEFAULT_TAGS)
    }

    if (savedHabitMappings) {
      setHabitMappings(savedHabitMappings)
      console.log("[v0] Loaded habit mappings from localStorage:", savedHabitMappings)
    }
  }, [])

  useEffect(() => {
    setTags((prevTags) => {
      const existingTagNames = prevTags.map((tag) => tag.name)
      const newTags = PREDEFINED_TAGS.filter((predefinedTag) => !existingTagNames.includes(predefinedTag.name)).map(
        (predefinedTag) => ({
          ...predefinedTag,
          id: `predefined-${predefinedTag.name.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
        }),
      )
      const updatedTags = [...prevTags, ...newTags]

      saveToLocalStorage(STORAGE_KEYS.TAGS, updatedTags)
      return updatedTags
    })
  }, [])

  const addCategory = useCallback((category: Omit<Category, "id">) => {
    const newCategory: Category = {
      ...category,
      id: `custom-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    }
    setCategories((prev) => {
      const updated = [...prev, newCategory]
      saveToLocalStorage(STORAGE_KEYS.CATEGORIES, updated)
      return updated
    })
    return newCategory.id
  }, [])

  const updateCategory = useCallback((id: string, updates: Partial<Category>) => {
    setCategories((prev) => {
      const updated = prev.map((cat) => (cat.id === id ? { ...cat, ...updates } : cat))
      saveToLocalStorage(STORAGE_KEYS.CATEGORIES, updated)
      return updated
    })
  }, [])

  const deleteCategory = useCallback((id: string) => {
    setCategories((prev) => {
      const updated = prev.filter((cat) => cat.id !== id)
      saveToLocalStorage(STORAGE_KEYS.CATEGORIES, updated)
      return updated
    })
    // Remove category from habit mappings
    setHabitMappings((prev) => {
      const updated = prev.map((mapping) => ({
        ...mapping,
        categoryIds: mapping.categoryIds.filter((catId) => catId !== id),
        primaryCategoryId: mapping.primaryCategoryId === id ? undefined : mapping.primaryCategoryId,
      }))
      saveToLocalStorage(STORAGE_KEYS.HABIT_MAPPINGS, updated)
      return updated
    })
  }, [])

  const addTag = useCallback((tag: Omit<Tag, "id">) => {
    const newTag: Tag = {
      ...tag,
      id: `tag-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    }
    setTags((prev) => {
      const updated = [...prev, newTag]
      saveToLocalStorage(STORAGE_KEYS.TAGS, updated)
      return updated
    })
    return newTag.id
  }, [])

  const updateTag = useCallback((id: string, updates: Partial<Tag>) => {
    setTags((prev) => {
      const updated = prev.map((tag) => (tag.id === id ? { ...tag, ...updates } : tag))
      saveToLocalStorage(STORAGE_KEYS.TAGS, updated)
      return updated
    })
  }, [])

  const deleteTag = useCallback((id: string) => {
    setTags((prev) => {
      const updated = prev.filter((tag) => tag.id !== id)
      saveToLocalStorage(STORAGE_KEYS.TAGS, updated)
      return updated
    })
    // Remove tag from habit mappings
    setHabitMappings((prev) => {
      const updated = prev.map((mapping) => ({
        ...mapping,
        tags: mapping.tags.filter((tagId) => tagId !== id),
      }))
      saveToLocalStorage(STORAGE_KEYS.HABIT_MAPPINGS, updated)
      return updated
    })
  }, [])

  const updateHabitMapping = useCallback((habitName: string, mapping: Partial<HabitCategoryMapping>) => {
    setHabitMappings((prev) => {
      const existingIndex = prev.findIndex((m) => m.habitName === habitName)
      const newMapping: HabitCategoryMapping = {
        habitName,
        categoryIds: [],
        tags: [],
        difficulty: 5,
        ...mapping,
      }

      let updated: HabitCategoryMapping[]
      if (existingIndex >= 0) {
        updated = [...prev]
        updated[existingIndex] = { ...updated[existingIndex], ...mapping }
      } else {
        updated = [...prev, newMapping]
      }

      saveToLocalStorage(STORAGE_KEYS.HABIT_MAPPINGS, updated)
      console.log("[v0] Saved habit mapping for", habitName, ":", mapping)
      return updated
    })
  }, [])

  const getHabitMapping = useCallback(
    (habitName: string): HabitCategoryMapping | undefined => {
      return habitMappings.find((m) => m.habitName === habitName)
    },
    [habitMappings],
  )

  const getCategoryById = useCallback(
    (id: string): Category | undefined => {
      return categories.find((cat) => cat.id === id)
    },
    [categories],
  )

  const getTagById = useCallback(
    (id: string): Tag | undefined => {
      return tags.find((tag) => tag.id === id)
    },
    [tags],
  )

  const updateFilters = useCallback((newFilters: Partial<FilterOptions>) => {
    setFilters((prev) => ({ ...prev, ...newFilters }))
  }, [])

  const clearFilters = useCallback(() => {
    setFilters({
      categoryIds: [],
      tagIds: [],
      difficultyRange: [1, 10],
      completionRateRange: [0, 100],
    })
  }, [])

  const addHabitMapping = useCallback((habitName: string, mapping: Partial<HabitCategoryMapping>) => {
    const newMapping: HabitCategoryMapping = {
      habitName,
      categoryIds: [],
      tags: [],
      difficulty: 5,
      ...mapping,
    }
    setHabitMappings((prev) => {
      const updated = [...prev, newMapping]
      saveToLocalStorage(STORAGE_KEYS.HABIT_MAPPINGS, updated)
      return updated
    })
  }, [])

  const removeHabitMapping = useCallback((habitName: string) => {
    setHabitMappings((prev) => {
      const updated = prev.filter((mapping) => mapping.habitName !== habitName)
      saveToLocalStorage(STORAGE_KEYS.HABIT_MAPPINGS, updated)
      return updated
    })
  }, [])

  const editHabitMapping = useCallback((oldName: string, newNameOrMapping: string | Partial<HabitCategoryMapping>) => {
    setHabitMappings((prev) => {
      if (typeof newNameOrMapping === 'string') {
        // Handle string case (renaming a habit)
        const updated = prev.map((mapping) =>
          mapping.habitName === oldName ? { ...mapping, habitName: newNameOrMapping } : mapping,
        )
        saveToLocalStorage(STORAGE_KEYS.HABIT_MAPPINGS, updated)
        return updated
      } else {
        // Handle mapping update case
        const updated = prev.map((mapping) =>
          mapping.habitName === oldName ? { ...mapping, ...newNameOrMapping } : mapping,
        )
        saveToLocalStorage(STORAGE_KEYS.HABIT_MAPPINGS, updated)
        return updated
      }
    })
  }, [])

  const loadConfigurations = useCallback(
    (data: { categories?: Category[]; tags?: Tag[]; habitMappings?: HabitCategoryMapping[] }) => {
      if (data.categories) {
        setCategories(data.categories)
        saveToLocalStorage(STORAGE_KEYS.CATEGORIES, data.categories)
      }

      if (data.tags) {
        setTags(data.tags)
        saveToLocalStorage(STORAGE_KEYS.TAGS, data.tags)
      }

      if (data.habitMappings) {
        setHabitMappings(data.habitMappings)
        saveToLocalStorage(STORAGE_KEYS.HABIT_MAPPINGS, data.habitMappings)
        console.log("[v0] Loaded habit mappings from import:", data.habitMappings)
      }
    },
    [],
  )

  return {
    categories,
    tags,
    habitMappings,
    filters,
    addCategory,
    updateCategory,
    deleteCategory,
    addTag,
    updateTag,
    deleteTag,
    updateHabitMapping,
    getHabitMapping,
    getCategoryById,
    getTagById,
    updateFilters,
    clearFilters,
    addHabitMapping,
    removeHabitMapping,
    editHabitMapping,
    loadConfigurations, // Export new function for loading imported configurations
  }
}
