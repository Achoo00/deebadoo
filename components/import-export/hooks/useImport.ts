import { useState, useCallback } from 'react';
import { ImportExportData, ImportPreview } from '../types';

export interface ImportState {
  isImporting: boolean;
  error: string | null;
  preview: ImportPreview | null;
  progress: number;
}

const validateImportData = (data: any): { isValid: boolean; errors: string[]; warnings: string[] } => {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Basic validation
  if (!data) {
    errors.push('No data provided');
    return { isValid: false, errors, warnings };
  }

  // Check required fields
  const requiredFields = ['version', 'exportDate', 'habitData'];
  requiredFields.forEach(field => {
    if (!(field in data)) {
      errors.push(`Missing required field: ${field}`);
    }
  });

  // Handle legacy format where categories and tags are embedded in habits
  if (data.habits && Array.isArray(data.habits)) {
    if (!data.categories) {
      // Extract unique categories from habits
      const categorySet = new Set<string>();
      data.habits.forEach((habit: any) => {
        if (habit.primaryCategoryId) {
          categorySet.add(habit.primaryCategoryId);
        }
        if (Array.isArray(habit.categoryIds)) {
          habit.categoryIds.forEach((catId: string) => categorySet.add(catId));
        }
      });
      
      // Create categories array with default values
      data.categories = Array.from(categorySet).map(id => ({
        id,
        name: id.charAt(0).toUpperCase() + id.slice(1), // Capitalize first letter
        color: '#808080', // Default gray color
        icon: 'tag' // Default icon
      }));
      
      warnings.push('Categories were automatically generated from habit data');
    }
    
    // Ensure habitMappings exist
    if (!data.habitMappings) {
      data.habitMappings = data.habits.map((habit: any) => ({
        habitName: habit.habitName,
        categoryIds: Array.isArray(habit.categoryIds) ? habit.categoryIds : [],
        primaryCategoryId: habit.primaryCategoryId,
        tags: Array.isArray(habit.tags) ? habit.tags : [],
        difficulty: typeof habit.difficulty === 'number' ? habit.difficulty : 5
      }));
    }
  }

  // Version check
  if (data.version && data.version !== '1.0.0') {
    warnings.push(`Importing from a different version (${data.version}). Some features may not work as expected.`);
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
};

export function useImport() {
  const [state, setState] = useState<ImportState>({
    isImporting: false,
    error: null,
    preview: null,
    progress: 0,
  });

  const validateFile = useCallback(async (file: File): Promise<ImportPreview> => {
    try {
      const fileContent = await file.text();
      const data = JSON.parse(fileContent);
      
      const { isValid, errors, warnings } = validateImportData(data);
      
      // Calculate import stats
      const stats = {
        habitsToImport: data.habitData?.habits?.length || 0,
        completionsToImport: data.habitData?.completions?.length || 0,
        categoriesCount: data.categories?.length || 0,
        tagsCount: data.tags?.length || 0,
        dateRange: data.metadata?.dateRange || { start: 'N/A', end: 'N/A' },
      };

      const preview: ImportPreview = {
        isValid,
        errors,
        warnings,
        data: isValid ? data : undefined,
        stats,
      };

      setState(prev => ({
        ...prev,
        preview,
        error: null,
      }));

      return preview;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to parse import file';
      setState(prev => ({
        ...prev,
        error: errorMessage,
        preview: {
          isValid: false,
          errors: [errorMessage],
          warnings: [],
          stats: {
            habitsToImport: 0,
            completionsToImport: 0,
            categoriesCount: 0,
            tagsCount: 0,
            dateRange: { start: 'N/A', end: 'N/A' },
          },
        },
      }));
      throw error;
    }
  }, []);

  const executeImport = useCallback(async (data: ImportExportData, mode: 'merge' | 'replace' = 'merge') => {
    setState(prev => ({
      ...prev,
      isImporting: true,
      progress: 0,
      error: null,
    }));

    try {
      // Simulate import progress
      const steps = 5;
      for (let i = 1; i <= steps; i++) {
        await new Promise(resolve => setTimeout(resolve, 200));
        setState(prev => ({
          ...prev,
          progress: (i / steps) * 100,
        }));
      }

      // In a real app, you would process and save the data here
      // For now, we'll just return the data
      return data;
    } catch (error) {
      console.error('Import failed:', error);
      setState(prev => ({
        ...prev,
        error: error instanceof Error ? error.message : 'Failed to import data',
      }));
      throw error;
    } finally {
      setState(prev => ({
        ...prev,
        isImporting: false,
      }));
    }
  }, []);

  const reset = useCallback(() => {
    setState({
      isImporting: false,
      error: null,
      preview: null,
      progress: 0,
    });
  }, []);

  return {
    ...state,
    validateFile,
    executeImport,
    reset,
  };
}
