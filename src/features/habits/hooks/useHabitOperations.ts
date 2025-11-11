"use client"

import { useCallback } from "react"
import { useHabits } from "./useHabits"
import { useCategories } from "@/hooks/use-categories"
import type { HabitCategoryMapping } from "@/lib/types"
import { format } from "date-fns"

/**
 * Hook that combines habit and category operations
 * Provides a unified interface for managing habits and their category mappings
 */
export function useHabitOperations() {
  const { addCompletion, removeCompletion } = useHabits()
  const { addHabitMapping, removeHabitMapping, editHabitMapping } = useCategories()

  /**
   * Adds a new habit with its category mapping
   */
  const handleAddHabit = useCallback(async (
    habitName: string, 
    configuration: Partial<HabitCategoryMapping>
  ) => {
    try {
      // Add the habit by adding a completion for today
      const today = format(new Date(), 'yyyy-MM-dd')
      await addCompletion(habitName, today)
      
      // Then add the category mapping
      if (addHabitMapping) {
        addHabitMapping(habitName, configuration)
      }
    } catch (error) {
      console.error("Failed to add habit:", error)
      throw error
    }
  }, [addCompletion, addHabitMapping])

  /**
   * Removes a habit and its category mapping
   */
  const handleRemoveHabit = useCallback(async (habitName: string) => {
    try {
      // Remove all completions for this habit
      // Note: This is a simplified approach. In a real app, you might want to 
      // implement a proper removeHabit method in the habitService
      const today = format(new Date(), 'yyyy-MM-dd')
      await removeCompletion(habitName, today)
      
      // Then remove the category mapping
      if (removeHabitMapping) {
        removeHabitMapping(habitName)
      }
    } catch (error) {
      console.error("Failed to remove habit:", error)
      throw error
    }
  }, [removeCompletion, removeHabitMapping])

  /**
   * Edits a habit's name and updates its category mapping
   */
  const handleEditHabitName = useCallback(async (oldName: string, newName: string) => {
    try {
      // Note: Since we don't have a direct editHabitName method,
      // we'll need to implement this by:
      // 1. Getting all completions for the old habit name
      // 2. Creating new completions for the new habit name
      // 3. Removing the old completions
      // For now, we'll just update the category mapping
      
      // Update the category mapping
      if (editHabitMapping) {
        editHabitMapping(oldName, newName)
      }
    } catch (error) {
      console.error("Failed to edit habit name:", error)
      throw error
    }
  }, [editHabitMapping])

  return {
    handleAddHabit,
    handleRemoveHabit,
    handleEditHabitName,
  }
}
