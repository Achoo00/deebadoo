export interface HabitData {
  [date: string]: string[] // YYYY-MM-DD format -> array of habit names
}

export interface HabitStats {
  habitName: string
  totalCompletions: number
  weeklyFrequency: number
  daysSinceLastCompletion: number
  completionsThisMonth: number
}

// New types for enhanced features
export interface Category {
  id: string
  name: string
  color: string
  icon: string
  description?: string
}

export interface Tag {
  id: string
  name: string
  color: string
}

export interface HabitWithCategory extends HabitStats {
  categoryId?: string
  primaryCategoryId?: string
  tags: string[]
  difficulty?: number
  xp?: number
  level?: number
}

export interface HabitCategoryMapping {
  habitName: string
  categoryIds: string[]
  primaryCategoryId?: string
  tags: string[]
  difficulty: number
}

export interface AppState {
  habitStats: HabitStats[]
  categories: Category[]
  tags: Tag[]
  habitMappings: HabitCategoryMapping[]
  isLoading: boolean
  error: string | null
  fileName: string | null
}

export interface FileUploadResult {
  success: boolean
  data?: HabitStats[]
  error?: string
}

export interface FilterOptions {
  categoryIds: string[]
  tagIds: string[]
  difficultyRange: [number, number]
  completionRateRange: [number, number]
}
