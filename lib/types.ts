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

export interface XPCalculation {
  baseXP: number
  baseDifficulty: number
  scaledDifficulty: number
  difficultyMultiplier: number
  streakBonus: number
  consistencyBonus: number
  totalXP: number
  daysSinceLastCompletion: number
}

export interface HabitXPStats {
  habitName: string
  categoryId?: string
  totalXP: number
  averageXPPerCompletion: number
  lastCompletionXP: XPCalculation
  currentStreak: number
  longestStreak: number
  consistencyScore: number
  level?: number
  progress?: number
  xp?: number // For backward compatibility
}

export interface CategoryXP {
  categoryId: string
  xp: number
  level: number
  progress: number
  totalXP: number
  currentLevelXP: number
  nextLevelXP: number
}

export interface XPLevelInfo {
  level: number
  currentLevelXP: number
  nextLevelXP: number
  progress: number
}

export interface HabitFrequency {
  period: "daily" | "weekly" | "monthly"
  target: number
}

export interface HabitWithCategory extends HabitStats {
  categoryId?: string
  primaryCategoryId?: string
  tags: string[]
  difficulty?: number
  xp?: number
  level?: number
  estimatedTime?: number
  frequency?: HabitFrequency
}

export interface HabitCategoryMapping {
  habitName: string
  categoryIds: string[]
  primaryCategoryId?: string
  tags: string[]
  difficulty: number
  estimatedTime?: number
  frequency?: HabitFrequency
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
  estimatedTime?: number
  frequency?: HabitFrequency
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
export interface HabitNote {
  id: string
  description: string
  startDate: string // YYYY-MM-DD
  endDate: string   // YYYY-MM-DD
  createdAt: string
}

export interface ChecklistTabProps {
  habitData: HabitData
  habitStats: HabitStats[]
  habitMappings: HabitCategoryMapping[]
  categories: Category[]
  tags: Tag[]
  selectedWeekFromChart: Date | null
  setSelectedWeekFromChart: (date: Date | null) => void
  addCompletion: (habitName: string, date: string) => void
  removeCompletion: (habitName: string, date: string) => void
  bulkComplete: (habitNames: string[], date: string) => void
  getCategoryById: (id: string) => Category | undefined
  getTagById: (id: string) => Tag | undefined
  notes?: HabitNote[]
  onAddNote?: (note: Omit<HabitNote, "id" | "createdAt">) => void
  onDeleteNote?: (id: string) => void
}
