import { habitRepository } from "@/src/data/habitRepository"
import type { HabitData } from "@/src/types"

/**
 * Service for handling habit data persistence
 * Wraps the habit repository with additional business logic if needed
 */
export const habitService = {
  /**
   * Load all habit data
   */
  async loadHabits(): Promise<HabitData> {
    try {
      return await habitRepository.getAll()
    } catch (error) {
      console.error('Failed to load habits:', error)
      throw new Error('Failed to load habits')
    }
  },

  /**
   * Save habit data
   */
  async saveHabits(data: HabitData): Promise<void> {
    try {
      await habitRepository.save(data)
    } catch (error) {
      console.error('Failed to save habits:', error)
      throw new Error('Failed to save habits')
    }
  },

  /**
   * Add a completion for a habit on a specific date
   */
  async addCompletion(habitName: string, date: string, data: HabitData): Promise<HabitData> {
    try {
      // Create a new object with the updated habit data
      const updatedData = { ...data }
      if (!updatedData[date]) {
        updatedData[date] = []
      }
      if (!updatedData[date].includes(habitName)) {
        updatedData[date] = [...updatedData[date], habitName]
      }
      await this.saveHabits(updatedData)
      return updatedData
    } catch (error) {
      console.error('Failed to add completion:', { habitName, date, error })
      throw new Error('Failed to add habit completion')
    }
  },

  /**
   * Remove a completion for a habit on a specific date
   */
  async removeCompletion(habitName: string, date: string, data: HabitData): Promise<HabitData> {
    try {
      const updatedData = { ...data }
      if (updatedData[date]) {
        updatedData[date] = updatedData[date].filter(name => name !== habitName)
        // Remove the date entry if no more habits for that date
        if (updatedData[date].length === 0) {
          delete updatedData[date]
        }
        await this.saveHabits(updatedData)
      }
      return updatedData
    } catch (error) {
      console.error('Failed to remove completion:', { habitName, date, error })
      throw new Error('Failed to remove habit completion')
    }
  },

  /**
   * Process and import habit data from a file
   */
  async importHabits(file: File): Promise<HabitData> {
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      // Add any additional processing/validation here
      return data
    } catch (error) {
      console.error('Failed to import habits:', error)
      throw new Error('Invalid file format or corrupted data')
    }
  },

  /**
   * Export habit data to a file
   */
  exportHabits(data: HabitData, fileName: string = 'habits-export.json'): void {
    try {
      const dataStr = JSON.stringify(data, null, 2)
      const dataBlob = new Blob([dataStr], { type: 'application/json' })
      const url = URL.createObjectURL(dataBlob)
      const link = document.createElement('a')
      link.href = url
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (error) {
      console.error('Failed to export habits:', error)
      throw new Error('Failed to export habits')
    }
  }
}
