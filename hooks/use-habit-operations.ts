import { useHabitData } from "../src/features/habits/hooks/useHabitData"
import { useCategories } from "./use-categories"
import type { HabitCategoryMapping, HabitConfiguration } from "@/lib/types"

export function useHabitOperations() {
  const { addHabit, removeHabit, editHabitName } = useHabitData()
  const { addHabitMapping, removeHabitMapping, editHabitMapping } = useCategories()

  const handleAddHabit = (habitName: string, configuration: Partial<HabitCategoryMapping>) => {
    // Convert HabitCategoryMapping to HabitConfiguration
    const habitConfig: Omit<HabitConfiguration, 'habitName' | 'createdAt' | 'updatedAt'> = {
      categories: configuration.categoryIds || [],
      primaryCategoryId: configuration.primaryCategoryId,
      tags: configuration.tags || [],
      difficulty: configuration.difficulty || 1
    }
    
    addHabit(habitName, habitConfig)
    addHabitMapping(habitName, configuration)
  }

  const handleRemoveHabit = (habitName: string) => {
    removeHabit(habitName)
    removeHabitMapping(habitName)
  }

  const handleEditHabitName = (oldName: string, newName: string) => {
    editHabitName(oldName, newName)
    editHabitMapping(oldName, newName)
  }

  return {
    handleAddHabit,
    handleRemoveHabit,
    handleEditHabitName,
  }
}
