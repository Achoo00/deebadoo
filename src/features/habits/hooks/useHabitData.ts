import { useState, useCallback, useEffect, useRef } from 'react';
import type { HabitData, HabitStats, HabitConfiguration, Category, Tag } from '@/lib/types';
import { calculateHabitStats } from '@/lib/habit-analytics';
import { habitRepository } from '@/src/data/habitRepository';

type UseHabitDataProps = {
  onConfigurationsLoad?: (config: {
    habits: HabitConfiguration[];
    categories: Category[];
    tags: Tag[];
  }) => void;
};

type FileOperationResult = {
  success: boolean;
  error?: string;
  data?: any;
};

export function useHabitData({ onConfigurationsLoad }: UseHabitDataProps = {}) {
  console.log('[useHabitData] Hook is being used');
  const [habitData, setHabitData] = useState<HabitData>({});
  const [habitStats, setHabitStats] = useState<HabitStats[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  // Initial load from repository
  useEffect(() => {
    if (!isInitialized) {
      console.log('[useHabitData] Initializing data from repository');
      try {
        const savedData = habitRepository.getAll();
        const savedFileName = habitRepository.getFileName();

        if (Object.keys(savedData).length > 0) {
          setHabitData(savedData);
          if (savedFileName) {
            setFileName(savedFileName);
          }
        }
      } catch (err) {
        console.error('[useHabitData] Failed to load initial data:', err);
      } finally {
        setIsInitialized(true);
      }
    }
  }, [isInitialized]);

  // Save to repository whenever habitData changes
  useEffect(() => {
    if (isInitialized) {
      try {
        habitRepository.save(habitData);
        if (fileName) {
          habitRepository.saveFileName(fileName);
        }
      } catch (err) {
        console.error('[useHabitData] Failed to save data:', err);
      }
    }
  }, [habitData, fileName, isInitialized]);

  // Calculate stats whenever habitData changes
  useEffect(() => {
    if (Object.keys(habitData).length > 0) {
      console.log('[useHabitData] Calculating stats for habit data');
      try {
        const stats = calculateHabitStats(habitData);
        console.log('[useHabitData] Calculated stats:', stats);
        setHabitStats(stats);
      } catch (err) {
        console.error('[useHabitData] Error calculating stats:', err);
        setHabitStats([]);
      }
    } else {
      setHabitStats([]);
    }
  }, [habitData]);

  // Debug logs after state initialization
  console.log('[useHabitData] State - habitData:', Object.keys(habitData).length, 'habits');
  console.log('[useHabitData] State - habitStats:', habitStats.length, 'stats');

  const processFile = useCallback(async (file: File): Promise<FileOperationResult> => {
    try {
      setIsLoading(true);
      setError(null);

      const content = await file.text();
      const data = JSON.parse(content);

      // Process habits data
      const habitsData: HabitData = {};
      if (data.habits) {
        data.habits.forEach((habit: { name: string; completions: string[] }) => {
          habitsData[habit.name] = habit.completions || [];
        });
      }

      // Process stats
      const statsData = data.stats || [];

      // Update state in a single batch
      setHabitData(habitsData);
      setHabitStats(statsData);
      setFileName(file.name);

      // Call the callback if provided with the expected format
      if (onConfigurationsLoad) {
        onConfigurationsLoad({
          habits: data.habits || [],
          categories: data.categories || [],
          tags: data.tags || []
        });
      }

      // Log the processed data for debugging
      console.log('[useHabitData] Processed data:', {
        habits: Object.keys(habitsData),
        stats: statsData.length,
        categories: data.categories?.length || 0,
        tags: data.tags?.length || 0
      });

      return {
        success: true,
        data: {
          habits: habitsData,
          stats: statsData,
          categories: data.categories || [],
          tags: data.tags || []
        }
      };
    } catch (err) {
      const error = err instanceof Error ? err : new Error('Failed to process file');
      setError(error);
      return { success: false, error: error.message };
    } finally {
      setIsLoading(false);
    }
  }, [onConfigurationsLoad]);

  const resetData = useCallback((): FileOperationResult => {
    setHabitData({});
    setHabitStats([]);
    setFileName(null);
    setError(null);
    habitRepository.clear();
    return { success: true };
  }, []);

  const addCompletion = useCallback((habitName: string, date: string): FileOperationResult => {
    const dateStr = date; // YYYY-MM-DD format
    setHabitData(prev => ({
      ...prev,
      [dateStr]: [...(prev[dateStr] || []), habitName]
    }));
    return { success: true };
  }, []);

  const removeCompletion = useCallback((habitName: string, date: string): FileOperationResult => {
    const dateStr = date;
    setHabitData(prev => ({
      ...prev,
      [dateStr]: (prev[dateStr] || []).filter(name => name !== habitName)
    }));
    return { success: true };
  }, []);

  const bulkComplete = useCallback((habits: string[], date: string): FileOperationResult => {
    const dateStr = date;
    setHabitData(prev => ({
      ...prev,
      [dateStr]: [...new Set([...(prev[dateStr] || []), ...habits])]
    }));
    return { success: true };
  }, []);

  const addHabit = useCallback((name: string, configuration: Omit<HabitConfiguration, 'habitName' | 'createdAt' | 'updatedAt'>): FileOperationResult => {
    // The actual habit data is stored in the format { [date]: string[] }
    // No need to store configuration here as it's handled by the categories hook
    return { success: true };
  }, []);

  const removeHabit = useCallback((name: string): FileOperationResult => {
    // Remove all completions for this habit
    setHabitData(prev => {
      const newData = { ...prev };
      for (const date in newData) {
        newData[date] = newData[date].filter(habitName => habitName !== name);
        if (newData[date].length === 0) {
          delete newData[date];
        }
      }
      return newData;
    });
    return { success: true };
  }, []);

  const editHabitName = useCallback((oldName: string, newName: string): FileOperationResult => {
    // Update all instances of the habit name in the data
    setHabitData(prev => {
      const newData: HabitData = {};
      for (const date in prev) {
        newData[date] = prev[date].map(habitName =>
          habitName === oldName ? newName : habitName
        );
      }
      return newData;
    });
    return { success: true };
  }, []);

  return {
    habitData,
    habitStats,
    isLoading,
    error,
    fileName,
    processFile,
    resetData,
    addCompletion,
    removeCompletion,
    bulkComplete,
    addHabit,
    removeHabit,
    editHabitName,
    setHabitData,
    setHabitStats
  };
}
