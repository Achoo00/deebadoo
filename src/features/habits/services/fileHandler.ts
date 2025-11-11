import type { HabitData } from "@/src/types"

/**
 * Service for handling file operations related to habit data
 */
export const fileHandler = {
  /**
   * Export habit data to a JSON file
   */
  exportToFile(data: HabitData, fileName: string = 'habits-export.json'): void {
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
  },

  /**
   * Import habit data from a file
   */
  async importFromFile(file: File): Promise<HabitData> {
    try {
      const text = await file.text()
      const data = JSON.parse(text)
      return data as HabitData
    } catch (error) {
      console.error('Failed to import habits:', error)
      throw new Error('Invalid file format or corrupted data')
    }
  },

  /**
   * Validate imported file content
   */
  validateFileContent(content: unknown): content is HabitData {
    // Basic validation - can be enhanced with more specific checks
    return (
      typeof content === 'object' &&
      content !== null &&
      !Array.isArray(content)
    )
  }
}
