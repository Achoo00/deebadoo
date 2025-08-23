export interface HabitData {
  [date: string]: string[] // YYYY-MM-DD format -> array of habit names
}

export interface HabitStats {
  habitName: string
  totalCompletions: number
  weeklyFrequency: number
  daysSinceLastCompletion: number
  completionsThisMonth: number
  currentStreak: number
  longestStreak: number
  lastCompleted?: string
  completionRate: number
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

export const PREDEFINED_TAGS: Omit<Tag, "id">[] = [
  { name: "Daily", color: "#10b981" },
  { name: "Weekly", color: "#3b82f6" },
  { name: "Monthly", color: "#8b5cf6" },
  { name: "2x/Week", color: "#f59e0b" },
  { name: "3x/Week", color: "#ef4444" },
  { name: "4x/Week", color: "#ec4899" },
]

export interface HabitConfiguration {
  habitName: string
  categories: string[]
  primaryCategoryId?: string
  tags: string[]
  difficulty: number
  createdAt: string
  updatedAt: string
}

export interface HabitConfigurationExport {
  habits: HabitConfiguration[]
  categories: Category[]
  tags: Tag[]
  exportedAt: string
  version: string
}
