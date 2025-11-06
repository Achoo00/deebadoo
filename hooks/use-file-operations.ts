import { useState, useCallback } from "react"
import { useHabitData } from "./use-habit-data"
import { useCategories } from "./use-categories"
import { validateHabitData } from "@/lib/validation"
import type { HabitData, HabitWithCategory, HabitStats } from "@/lib/types"
import type { ImportExportData } from "@/components/tabs/types"

interface UseFileOperationsProps {
  processFile: (file: File) => Promise<{ success: boolean; error?: string; data?: any }>
  resetData: () => void
}

export function useFileOperations({ processFile, resetData }: UseFileOperationsProps) {
  const { loadConfigurations } = useCategories()
  const [fileName, setFileName] = useState<string | null>(null)

  const handleFileImport = async (data: any, mode: "replace" | "merge" = "merge"): Promise<void> => {
    try {
      console.log(`[v0] Importing data in ${mode} mode`, data)

      if (mode === "replace") {
        // Reset existing data if in replace mode
        resetData()
      }

      // Extract and structure the data for loadConfigurations
      const importData = {
        categories: data.categories || [],
        tags: data.tags || [],
        habitMappings: data.habitMappings || [],
      }

      // Load the configurations
      await loadConfigurations(importData)

      // Process the habit data if it exists
      if (data.habitData) {
        // Clear existing habit data if in replace mode
        if (mode === "replace") {
          const emptyData: HabitData = {}
          // @ts-ignore - We know resetData updates the state
          resetData(emptyData)
        }

        // Add the imported habit data
        for (const [date, habits] of Object.entries(data.habitData as Record<string, string[]>)) {
          // @ts-ignore - We know the structure of the data
          await processFile({ date, habits }, "import")
        }
      }
    } catch (error) {
      console.error("Error importing data:", error)
      throw error
    }
  }

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) {
      console.error('No file selected')
      return { success: false, error: 'No file selected' }
    }

    console.log('Processing file:', file.name)

    try {
      // Read file content
      console.log('Reading file content...')
      const fileContent = await file.text()
      
      // Parse JSON
      console.log('Parsing JSON...')
      let data
      try {
        data = JSON.parse(fileContent)
      } catch (parseError) {
        console.error('Failed to parse JSON:', parseError)
        throw new Error('Invalid JSON format')
      }
      
      console.log('Validating data...')
      const validation = validateHabitData(data)
      if (!validation.isValid) {
        const errorMsg = validation.error || 'Invalid file format'
        console.error('Validation failed:', errorMsg)
        throw new Error(errorMsg)
      }

      console.log('Processing habit data...')
      
      // Process the file using the provided processFile function
      const result = await processFile(file)
      
      if (!result.success) {
        throw new Error(result.error || 'Failed to process file')
      }
      
      // Load configurations if they exist in the file
      if (data.categories || data.tags || data.habitMappings) {
        console.log('Loading configurations...')
        loadConfigurations({
          categories: data.categories || [],
          tags: data.tags || [],
          habitMappings: data.habitMappings || []
        })
      }

      // Reset data first if needed
      if (resetData) {
        console.log('Resetting existing data...')
        resetData()
      }
      
      // Save the file name
      console.log('Saving file name...')
      setFileName(file.name)
      localStorage.setItem('habitTrackerFileName', file.name)
      
      console.log('File processed successfully')
      return { 
        success: true,
        data: {
          habitData: data.habitData || data,
          habitStats: result.data || []
        }
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      console.error('File upload failed:', {
        error: errorMessage,
        file: file.name,
        stack: error instanceof Error ? error.stack : undefined
      })
      return { 
        success: false, 
        error: errorMessage 
      }
    }
  }

  const handleExport = (): ImportExportData => {
    // Get data from localStorage
    const categories = JSON.parse(localStorage.getItem("categories") || "[]")
    const tags = JSON.parse(localStorage.getItem("tags") || "[]")
    const habitMappings = JSON.parse(localStorage.getItem("habitMappings") || "[]")
    const habitData = JSON.parse(localStorage.getItem("habitData") || "{}")

    // Transform habitData into HabitWithCategory[] format
    const habits: HabitWithCategory[] = []
    
    // First, collect all unique habit names from habitData
    const habitNames = new Set<string>()
    Object.values(habitData).forEach((habitsForDay: any) => {
      if (Array.isArray(habitsForDay)) {
        habitsForDay.forEach(habitName => habitNames.add(habitName))
      }
    })

    // Create HabitWithCategory objects for each habit
    Array.from(habitNames).forEach(habitName => {
      const mapping = habitMappings.find((m: any) => m.habitName === habitName) || { tags: [] }
      const stats: Partial<HabitStats> = {
        habitName,
        totalCompletions: 0,
        weeklyFrequency: 0,
        daysSinceLastCompletion: 0,
        completionsThisMonth: 0,
        currentStreak: 0,
        longestStreak: 0,
        completionRate: 0
      }

      habits.push({
        ...stats,
        categoryId: mapping.primaryCategoryId,
        primaryCategoryId: mapping.primaryCategoryId,
        tags: mapping.tags || [],
        difficulty: mapping.difficulty
      } as HabitWithCategory)
    })

    const exportData: ImportExportData = {
      habits,
      categories,
      tags
    }

    // Create a blob and download link
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `habit-tracker-export-${new Date().toISOString().split('T')[0]}.json`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
    
    return exportData
  }

  return {
    fileName,
    handleFileImport,
    handleFileUpload,
    handleExport,
  }
}
