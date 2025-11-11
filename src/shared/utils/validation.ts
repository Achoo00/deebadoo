import type { HabitData, Category, Tag, HabitCategoryMapping } from "../../types"

export interface ValidationResult {
  isValid: boolean
  error?: string
  warnings?: string[]
}

export function isValidHabitName(name: string): boolean {
  return name.trim().length > 0 && name.length <= 100
}

export function isValidCategory(category: string): boolean {
  return category.trim().length > 0 && category.length <= 50
}

export function isValidTag(tag: string): boolean {
  return tag.trim().length > 0 && tag.length <= 30
}

export function isValidHexColor(color: string): boolean {
  return /^#[0-9A-Fa-f]{6}$/.test(color)
}

export function isValidDateKey(dateKey: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(dateKey)
}

export function validateHabitData(data: any): ValidationResult {
  const warnings: string[] = [];
  let habitData: HabitData = {};
  
  // Debug log the input data structure
  console.group('[validateHabitData] Input Data Analysis');
  console.log('Data type:', typeof data);
  console.log('Is object:', typeof data === 'object' && data !== null);
  
  if (data && typeof data === 'object') {
    console.log('Top-level keys:', Object.keys(data));
    console.log('Has date keys:', Object.keys(data).some(key => /^\d{4}-\d{2}-\d{2}$/.test(key)));
    console.log('Has habitData property:', 'habitData' in data);
    console.log('Data sample (first 2KB):', JSON.stringify(data).substring(0, 2000));
  }
  console.groupEnd();

  // Handle different data formats
  if (!data || typeof data !== 'object') {
    return {
      isValid: false,
      error: 'Invalid data format. Expected an object.'
    };
  }

  // Case 1: Full format with version and exportDate
  if ('habitData' in data) {
    if (data.habitData && typeof data.habitData === 'object' && !Array.isArray(data.habitData)) {
      console.log('[validateHabitData] Using full format with version and exportDate');
      habitData = data.habitData;
      
      // Add version and exportDate as warnings for reference
      if (data.version) {
        warnings.push(`Data version: ${data.version}`);
      }
      if (data.exportDate) {
        warnings.push(`Export date: ${data.exportDate}`);
      }
    } else if (Array.isArray(data.habitData)) {
      // Case 2: Template format with habitData as an array of {date, habits[]}
      console.log('[validateHabitData] Processing habitData array format');
      data.habitData.forEach((entry: any) => {
        if (entry.date && Array.isArray(entry.habits)) {
          habitData[entry.date] = [...(habitData[entry.date] || []), ...entry.habits];
        }
      });
    } else {
      return {
        isValid: false,
        error: 'Invalid habitData format: expected an object or array',
        warnings
      };
    }
  }
  // Case 3: Template format with habits array
  else if ('habits' in data && Array.isArray(data.habits)) {
    console.log('[validateHabitData] Processing habits array format');
    data.habits.forEach((habit: any) => {
      if (habit.completions && Array.isArray(habit.completions)) {
        habit.completions.forEach((date: string) => {
          if (!habitData[date]) {
            habitData[date] = [];
          }
          if (habit.habitName && !habitData[date].includes(habit.habitName)) {
            habitData[date].push(habit.habitName);
          }
        });
      }
    });
  }
  // Case 4: Direct date-based format
  else if (Object.keys(data).some(key => /^\d{4}-\d{2}-\d{2}$/.test(key))) {
    console.log('[validateHabitData] Using direct date-based format');
    habitData = { ...data };
  }
  // Case 5: Invalid format
  else {
    return {
      isValid: false,
      error: 'Unrecognized data format. Expected one of: ' +
             '1. { habitData: { [date]: string[] } }\n' +
             '2. { habits: Array<{habitName: string, completions: string[]}> }\n' +
             '3. { [date]: string[] }',
      warnings
    };
  }

  // Debug log the processed habit data
  console.log('[validateHabitData] Processed habit data:', {
    dateCount: Object.keys(habitData).length,
    sampleDate: Object.keys(habitData)[0],
    sampleHabits: habitData[Object.keys(habitData)[0]]
  });

  // Validate the habit data structure
  const dateKeys = Object.keys(habitData);
  if (dateKeys.length === 0) {
    warnings.push('No habit data found');
  }

  // Check if all date keys are valid
  const invalidDates = dateKeys.filter(key => !isValidDateKey(key));
  if (invalidDates.length > 0) {
    return {
      isValid: false,
      error: `Invalid date format(s): ${invalidDates.slice(0, 5).join(', ')}${invalidDates.length > 5 ? '...' : ''}. Expected YYYY-MM-DD.`,
      warnings
    };
  }

  // Check if all values are arrays of strings
  for (const [date, habits] of Object.entries(habitData)) {
    if (!Array.isArray(habits)) {
      return {
        isValid: false,
        error: `Invalid habits data for ${date}. Expected array of habit names.`,
        warnings
      };
    }

    for (const habit of habits) {
      if (typeof habit !== 'string' || habit.trim().length === 0) {
        return {
          isValid: false,
          error: `Invalid habit name in ${date}. Expected non-empty string.`,
          warnings
        };
      }
    }
  }

  return {
    isValid: true,
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

export function validateCategory(category: Partial<Category>): ValidationResult {
  if (!category.name || typeof category.name !== "string") {
    return { isValid: false, error: "Category name is required and must be a string." }
  }

  if (category.name.trim().length === 0) {
    return { isValid: false, error: "Category name cannot be empty." }
  }

  if (category.name.length > 50) {
    return { isValid: false, error: "Category name must be 50 characters or less." }
  }

  if (category.color && !isValidHexColor(category.color)) {
    return { isValid: false, error: "Category color must be a valid hex color (e.g., #FF0000)." }
  }

  return { isValid: true }
}

export function validateTag(tag: Partial<Tag>): ValidationResult {
  if (!tag.name || typeof tag.name !== "string") {
    return { isValid: false, error: "Tag name is required and must be a string." }
  }

  if (tag.name.trim().length === 0) {
    return { isValid: false, error: "Tag name cannot be empty." }
  }

  if (tag.name.length > 30) {
    return { isValid: false, error: "Tag name must be 30 characters or less." }
  }

  if (tag.color && !isValidHexColor(tag.color)) {
    return { isValid: false, error: "Tag color must be a valid hex color (e.g., #FF0000)." }
  }

  return { isValid: true }
}

export function validateHabitMapping(mapping: Partial<HabitCategoryMapping>): ValidationResult {
  if (!mapping.habitName || typeof mapping.habitName !== "string") {
    return { isValid: false, error: "Habit name is required and must be a string." }
  }

  if (mapping.difficulty !== undefined) {
    if (typeof mapping.difficulty !== "number" || mapping.difficulty < 1 || mapping.difficulty > 10) {
      return { isValid: false, error: "Difficulty must be a number between 1 and 10." }
    }
  }

  return { isValid: true }
}

export function sanitizeInput(input: string): string {
  return input.trim().replace(/[<>]/g, "")
}

export function validateFileSize(file: File, maxSizeMB = 10): ValidationResult {
  const maxSizeBytes = maxSizeMB * 1024 * 1024
  if (file.size > maxSizeBytes) {
    return {
      isValid: false,
      error: `File size (${(file.size / 1024 / 1024).toFixed(2)}MB) exceeds maximum allowed size (${maxSizeMB}MB).`,
    }
  }
  return { isValid: true }
}
