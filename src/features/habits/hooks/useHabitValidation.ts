import { useCallback } from 'react'
import type { HabitData } from "@/src/types"
import { fileHandler } from "../services/fileHandler"

interface ValidationResult {
  isValid: boolean
  error?: string
  data?: HabitData
}

/**
 * Hook for validating habit data
 */
export function useHabitValidation() {
  /**
   * Validate habit data structure
   */
  const validateHabitData = useCallback((data: unknown): ValidationResult => {
    try {
      // Basic validation - can be enhanced with more specific checks
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return { 
          isValid: false, 
          error: 'Invalid data format: Expected an object with habit data' 
        }
      }

      // Ensure all values in the object are arrays of strings
      const entries = Object.entries(data as Record<string, unknown>)
      for (const [date, habits] of entries) {
        if (!Array.isArray(habits) || !habits.every(h => typeof h === 'string')) {
          return { 
            isValid: false, 
            error: `Invalid data format for date ${date}: Expected an array of habit names`
          }
        }
      }

      return { 
        isValid: true, 
        data: data as HabitData 
      }
    } catch (error) {
      return { 
        isValid: false, 
        error: error instanceof Error ? error.message : 'Unknown validation error' 
      }
    }
  }, [])

  /**
   * Validate and parse imported file
   */
  const validateAndParseFile = useCallback(async (file: File): Promise<ValidationResult> => {
    try {
      const content = await fileHandler.importFromFile(file)
      return validateHabitData(content)
    } catch (error) {
      return { 
        isValid: false, 
        error: error instanceof Error ? error.message : 'Failed to parse file' 
      }
    }
  }, [validateHabitData])

  return {
    validateHabitData,
    validateAndParseFile
  }
}
