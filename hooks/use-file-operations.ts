import { useState, useCallback } from "react";
import { useCategories } from "./use-categories";
import type { HabitData, HabitWithCategory, HabitStats, HabitCategoryMapping, Category, Tag } from "@/lib/types";
import type { ImportExportData } from "@/components/import-export/types";

type FileImportResult = {
  success: boolean;
  error?: string;
  data?: {
    habits?: HabitWithCategory[];
    stats?: HabitStats[];
    categories?: any[];
    tags?: any[];
    habitMappings?: any[];
    habitData?: Record<string, string[]>;
  };
};

// Using ImportExportData from @/components/import-export/types

interface UseFileOperationsProps {
  processFile: (file: File) => Promise<FileImportResult>;
  resetData: () => { success: boolean };
  success?: boolean; // Made optional
  onImport?: (data: ImportExportData, mode: 'replace' | 'merge') => Promise<void>;
  setHabitData: React.Dispatch<React.SetStateAction<Record<string, string[]>>>;
  setHabitMappings: React.Dispatch<React.SetStateAction<HabitCategoryMapping[]>>;
  habitData: Record<string, string[]>;
  habitMappings: HabitCategoryMapping[];
  categories?: Category[];
  tags?: Tag[];
  habitStats?: HabitStats[];
}

export function useFileOperations({ 
  processFile, 
  resetData, 
  success, 
  onImport, 
  setHabitData, 
  setHabitMappings, 
  habitData, 
  habitMappings, 
  categories = [], 
  tags = [], 
  habitStats = [] 
}: UseFileOperationsProps) {
  const { loadConfigurations } = useCategories();
  const [fileName, setFileName] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleFileImport = useCallback(
    async (file: File, mode: 'replace' | 'merge' = 'merge'): Promise<FileImportResult> => {
      try {
        setIsLoading(true);
        setError(null);
        console.log(`[useFileOperations] Starting file import in ${mode} mode`);

        if (mode === "replace") {
          console.log("[useFileOperations] Resetting existing data");
          await resetData();
        }

        // Process the file through the provided processFile function
        const result = await processFile(file);
        
        if (!result.success) {
          throw new Error(result.error || 'Failed to process file');
        }

        const { data } = result;
        
        if (!data) {
          throw new Error('No data returned from file processing');
        }

        console.log('[useFileOperations] Successfully processed file:', data);
        setFileName(file.name);
        
        // Load configurations if they exist in the data
        if (data.categories || data.tags) {
          await loadConfigurations({
            categories: data.categories || [],
            tags: data.tags || [],
            habitMappings: data.habitMappings || []
          });
        }
        
        return { success: true, data };
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        console.error('Error importing data:', error);
        return { success: false, error: errorMessage };
      } finally {
        setIsLoading(false);
      }
  }, [loadConfigurations, processFile, resetData]);

  const handleFileUpload = useCallback(async (data: ImportExportData, mode: 'replace' | 'merge' = 'merge'): Promise<{ success: boolean; error?: string }> => {
    setIsLoading(true);
    setError(null);

    try {
      console.log('Processing imported data...', { data });
      
      // Call the onImport callback if provided
      if (onImport) {
        console.log('Calling onImport callback with mode:', mode);
        await onImport(data, mode);
      } else {
        console.warn('No onImport handler provided, falling back to default import behavior');
        
        if (mode === 'replace') {
          await resetData();
        }
        
        // Load configurations if they exist in the data
        if (data.categories || data.tags) {
          try {
            await loadConfigurations({
              categories: data.categories || [],
              tags: data.tags || [],
              habitMappings: data.habitMappings || []
            });
          } catch (configError) {
            console.error('Error loading configurations:', configError);
            // Don't fail the entire import if config loading fails
          }
        }

        // Process the habits data
        if (data.habitData) {
          setHabitData(prev => ({
            ...(mode === 'merge' ? prev : {}),
            ...data.habitData
          }));
        }

        if (data.habitMappings) {
          setHabitMappings(prev => [
            ...(mode === 'merge' ? prev : []),
            ...data.habitMappings
          ]);
        }
      }

      setFileName(`imported-data-${new Date().toISOString()}.json`);
      return { success: true };
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    console.error('Data import failed:', {
      error: errorMessage,
      stack: error instanceof Error ? error.stack : undefined
    });
    setError(errorMessage);
    return { success: false, error: errorMessage };
  } finally {
    setIsLoading(false);
  }
}, [setIsLoading, setError, processFile, loadConfigurations]);

  const handleExport = (): ImportExportData => {
    // Use the data passed to the hook
    const allHabitData = { ...habitData };
    
    // Get all unique habit names from habitData
    const habitNames = new Set<string>();
    Object.values(allHabitData).forEach((habitsForDay: string[]) => {
      if (Array.isArray(habitsForDay)) {
        habitsForDay.forEach((habitName: string) => {
          if (typeof habitName === 'string') {
            habitNames.add(habitName);
          }
        });
      }
    });

    // Calculate total completions
    const totalCompletions = Object.values(allHabitData).reduce((sum: number, habitsForDay: any) => {
      return sum + (Array.isArray(habitsForDay) ? habitsForDay.length : 0);
    }, 0);

    // Get date range
    const sortedDates = Object.keys(allHabitData).filter(Boolean).sort();
    const startDate = sortedDates[0] || new Date().toISOString().split('T')[0];
    const endDate = sortedDates[sortedDates.length - 1] || new Date().toISOString().split('T')[0];

    // Create the export data matching the ImportExportData interface
    const exportData: ImportExportData = {
      version: '1.0.0',
      exportDate: new Date().toISOString(),
      metadata: {
        totalHabits: habitNames.size,
        totalCompletions,
        dateRange: {
          start: startDate,
          end: endDate
        }
      },
      habitData: allHabitData,
      categories: Array.isArray(categories) ? categories : [],
      tags: Array.isArray(tags) ? tags : [],
      habitMappings: Array.isArray(habitMappings) ? [...habitMappings] : [],
      settings: {}
    };

    // Create a blob and download link
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habit-tracker-export-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    
    return exportData;
  }

  return {
    fileName,
    handleFileImport,
    handleFileUpload,
    handleExport,
    isLoading,
    error,
  }
}
