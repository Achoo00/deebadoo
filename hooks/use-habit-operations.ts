import { useHabitData } from "./use-habit-data"
import { useCategories } from "./use-categories"
import type { HabitCategoryMapping } from "@/lib/types"

export function useHabitOperations() {
  const { addHabit, removeHabit, editHabitName } = useHabitData()
  const { addHabitMapping, removeHabitMapping, editHabitMapping } = useCategories()

  const handleAddHabit = (habitName: string, configuration: Partial<HabitCategoryMapping>) => {
    addHabit(habitName, configuration)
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
