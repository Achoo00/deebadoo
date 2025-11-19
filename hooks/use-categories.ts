"use client"

import { useState, useCallback, useEffect } from "react"
import { DEFAULT_CATEGORIES, DEFAULT_TAGS } from "@/lib/default-categories"
import { PREDEFINED_TAGS } from "@/lib/types"
import type { Category, Tag, HabitCategoryMapping, FilterOptions } from "@/lib/types"
import { habitRepository } from "@/src/data/habitRepository"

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
    try {
      const savedCategories = habitRepository.getCategories()
      const savedTags = habitRepository.getTags()
      const savedHabitMappings = habitRepository.getMappings()

      if (savedCategories && savedCategories.length > 0) {
        setCategories(savedCategories)
      }

      if (savedTags && savedTags.length > 0) {
        setTags(savedTags)
      } else {
        // Initialize with default tags if none saved
        setTags(DEFAULT_TAGS)
      }

      if (savedHabitMappings && savedHabitMappings.length > 0) {
        setHabitMappings(savedHabitMappings)
        console.log("[v0] Loaded habit mappings from localStorage:", savedHabitMappings)
      }
    } catch (error) {
      console.error("Failed to load categories/tags/mappings:", error)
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

      if (newTags.length > 0) {
        const updatedTags = [...prevTags, ...newTags]
        habitRepository.saveTags(updatedTags)
        return updatedTags
      }

      return prevTags
    })
  }, [])

  const addCategory = useCallback((category: Omit<Category, "id">) => {
    const newCategory: Category = {
      ...category,
      id: `custom-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    }
    setCategories((prev) => {
      const updated = [...prev, newCategory]
      habitRepository.saveCategories(updated)
      return updated
    })
    return newCategory.id
  }, [])

  const updateCategory = useCallback((id: string, updates: Partial<Category>) => {
    setCategories((prev) => {
      const updated = prev.map((cat) => (cat.id === id ? { ...cat, ...updates } : cat))
      habitRepository.saveCategories(updated)
      return updated
    })
  }, [])

  const deleteCategory = useCallback((id: string) => {
    setCategories((prev) => {
      const updated = prev.filter((cat) => cat.id !== id)
      habitRepository.saveCategories(updated)
      return updated
    })
    // Remove category from habit mappings
    setHabitMappings((prev) => {
      const updated = prev.map((mapping) => ({
        ...mapping,
        categoryIds: mapping.categoryIds.filter((catId) => catId !== id),
        primaryCategoryId: mapping.primaryCategoryId === id ? undefined : mapping.primaryCategoryId,
      }))
      habitRepository.saveMappings(updated)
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
      habitRepository.saveTags(updated)
      return updated
    })
    return newTag.id
  }, [])

  const updateTag = useCallback((id: string, updates: Partial<Tag>) => {
    setTags((prev) => {
      const updated = prev.map((tag) => (tag.id === id ? { ...tag, ...updates } : tag))
      habitRepository.saveTags(updated)
      return updated
    })
  }, [])

  const deleteTag = useCallback((id: string) => {
    setTags((prev) => {
      const updated = prev.filter((tag) => tag.id !== id)
      habitRepository.saveTags(updated)
      return updated
    })
    // Remove tag from habit mappings
    setHabitMappings((prev) => {
      const updated = prev.map((mapping) => ({
        ...mapping,
        tags: mapping.tags.filter((tagId) => tagId !== id),
      }))
      habitRepository.saveMappings(updated)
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

      habitRepository.saveMappings(updated)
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
      habitRepository.saveMappings(updated)
      return updated
    })
  }, [])

  const removeHabitMapping = useCallback((habitName: string) => {
    setHabitMappings((prev) => {
      const updated = prev.filter((mapping) => mapping.habitName !== habitName)
      habitRepository.saveMappings(updated)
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
        habitRepository.saveMappings(updated)
        return updated
      } else {
        // Handle mapping update case
        const updated = prev.map((mapping) =>
          mapping.habitName === oldName ? { ...mapping, ...newNameOrMapping } : mapping,
        )
        habitRepository.saveMappings(updated)
        return updated
      }
    })
  }, [])

  const loadConfigurations = useCallback(
    (data: { categories?: Category[]; tags?: Tag[]; habitMappings?: HabitCategoryMapping[] }) => {
      if (data.categories) {
        setCategories(data.categories)
        habitRepository.saveCategories(data.categories)
      }

      if (data.tags) {
        setTags(data.tags)
        habitRepository.saveTags(data.tags)
      }

      if (data.habitMappings) {
        setHabitMappings(data.habitMappings)
        habitRepository.saveMappings(data.habitMappings)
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
