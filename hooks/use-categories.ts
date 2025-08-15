"use client"

import { useState, useCallback, useEffect } from "react"
import { DEFAULT_CATEGORIES, DEFAULT_TAGS } from "@/lib/default-categories"
import { PREDEFINED_TAGS } from "@/lib/types"
import type { Category, Tag, HabitCategoryMapping, FilterOptions } from "@/lib/types"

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
    setTags((prevTags) => {
      const existingTagNames = prevTags.map((tag) => tag.name)
      const newTags = PREDEFINED_TAGS.filter((predefinedTag) => !existingTagNames.includes(predefinedTag.name)).map(
        (predefinedTag) => ({
          ...predefinedTag,
          id: `predefined-${predefinedTag.name.toLowerCase().replace(/[^a-z0-9]/g, "-")}`,
        }),
      )
      return [...prevTags, ...newTags]
    })
  }, [])

  const addCategory = useCallback((category: Omit<Category, "id">) => {
    const newCategory: Category = {
      ...category,
      id: `custom-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    }
    setCategories((prev) => [...prev, newCategory])
    return newCategory.id
  }, [])

  const updateCategory = useCallback((id: string, updates: Partial<Category>) => {
    setCategories((prev) => prev.map((cat) => (cat.id === id ? { ...cat, ...updates } : cat)))
  }, [])

  const deleteCategory = useCallback((id: string) => {
    setCategories((prev) => prev.filter((cat) => cat.id !== id))
    // Remove category from habit mappings
    setHabitMappings((prev) =>
      prev.map((mapping) => ({
        ...mapping,
        categoryIds: mapping.categoryIds.filter((catId) => catId !== id),
        primaryCategoryId: mapping.primaryCategoryId === id ? undefined : mapping.primaryCategoryId,
      })),
    )
  }, [])

  const addTag = useCallback((tag: Omit<Tag, "id">) => {
    const newTag: Tag = {
      ...tag,
      id: `tag-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
    }
    setTags((prev) => [...prev, newTag])
    return newTag.id
  }, [])

  const updateTag = useCallback((id: string, updates: Partial<Tag>) => {
    setTags((prev) => prev.map((tag) => (tag.id === id ? { ...tag, ...updates } : tag)))
  }, [])

  const deleteTag = useCallback((id: string) => {
    setTags((prev) => prev.filter((tag) => tag.id !== id))
    // Remove tag from habit mappings
    setHabitMappings((prev) =>
      prev.map((mapping) => ({
        ...mapping,
        tags: mapping.tags.filter((tagId) => tagId !== id),
      })),
    )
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

      if (existingIndex >= 0) {
        const updated = [...prev]
        updated[existingIndex] = { ...updated[existingIndex], ...mapping }
        return updated
      } else {
        return [...prev, newMapping]
      }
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
    setHabitMappings((prev) => [...prev, newMapping])
  }, [])

  const removeHabitMapping = useCallback((habitName: string) => {
    setHabitMappings((prev) => prev.filter((mapping) => mapping.habitName !== habitName))
  }, [])

  const editHabitMapping = useCallback((oldName: string, newName: string) => {
    setHabitMappings((prev) =>
      prev.map((mapping) => (mapping.habitName === oldName ? { ...mapping, habitName: newName } : mapping)),
    )
  }, [])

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
    addHabitMapping, // Export new habit mapping management functions
    removeHabitMapping,
    editHabitMapping,
  }
}
