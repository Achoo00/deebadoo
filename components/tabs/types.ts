import type { 
  HabitData, 
  HabitStats,
  Category,
  Tag,
  HabitWithCategory,
  HabitCategoryMapping,
  HabitConfiguration,
  HabitNote
} from "@/lib/types"

// Define types that aren't directly exported from lib/types
export interface HabitXPStats {
  habitName: string
  xp: number
  level: number
  progress: number
  totalXP: number
  averageXPPerCompletion: number
  lastCompletionXP: number
  currentStreak: number
  longestStreak: number
  consistencyScore: number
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

// Add this interface for XP level information
export interface XPLevelInfo {
  level: number
  currentLevelXP: number
  nextLevelXP: number
  progress: number
}

export interface BaseTabProps {
  habitData: HabitData
  habitStats: HabitStats[]
  getCategoryById: (id: string) => Category | undefined
  getTagById: (id: string) => Tag | undefined
}

export interface ChecklistTabProps extends BaseTabProps {
  selectedWeekFromChart: Date | null
  setSelectedWeekFromChart: (date: Date | null) => void
  addCompletion: (habitId: string, date: string) => void
  removeCompletion: (habitId: string, date: string) => void
  bulkComplete: (habitNames: string[], date: string) => void
  habitMappings: HabitCategoryMapping[]
  categories: Category[]
  tags: Tag[]
  notes?: HabitNote[]
  onAddNote?: (note: Omit<HabitNote, "id" | "createdAt">) => void
  onDeleteNote?: (id: string) => void
}

export interface AnalyticsTabProps extends BaseTabProps {
  addCompletion: (habitId: string, date: string) => void
  removeCompletion: (habitId: string, date: string) => void
  selectedWeekFromChart: Date | null
  setSelectedWeekFromChart: (date: Date | null) => void
  habitMappings: HabitCategoryMapping[]
  categories: Category[]
  tags: Tag[]
}

export interface XPTabProps extends BaseTabProps {
  habitXPStats: HabitXPStats[]  // Import or define this type
  categoryXPStats: CategoryXP[] // Import or define this type
  habitMappings: HabitCategoryMapping[]  // Add this line
  totalXP: number
  overallLevel: XPLevelInfo  // Changed from number to XPLevelInfo
  levelUpNotifications: Array<{ categoryId: string; newLevel: number }>
  dismissLevelUpNotification: (id: string) => void
  categories: Category[]
}

export interface HabitManagementTabProps {
  habitData: HabitData
  habitStats: HabitStats | HabitStats[]
  categories: Category[]
  tags: Tag[]
  habitMappings: HabitCategoryMapping[]
  onUpdateMapping: (habitName: string, mapping: Partial<HabitCategoryMapping>) => void
  getCategoryById: (id: string) => Category | undefined
  getTagById: (id: string) => Tag | undefined
  addHabit: (name: string, config: Partial<HabitCategoryMapping>) => void
  removeHabit: (id: string) => void
  editHabitName: (id: string, newName: string) => void
}

export interface CategoryManagementTabProps extends BaseTabProps {
  categories: Category[]
  tags: Tag[]
  habitMappings: HabitCategoryMapping[]  // Changed from any[]
  addCategory: (category: Omit<Category, 'id'>) => void
  updateCategory: (id: string, updates: Partial<Category>) => void
  deleteCategory: (id: string) => void
  addTag: (tag: Omit<Tag, 'id'>) => void
  updateTag: (id: string, updates: Partial<Tag>) => void
  deleteTag: (id: string) => void
  updateHabitMapping: (habitName: string, mapping: Partial<HabitCategoryMapping>) => void
  addHabitMapping: (habitName: string, mapping: Partial<HabitCategoryMapping>) => void
  removeHabitMapping: (id: string) => void
  editHabitMapping: (oldName: string, newName: string) => void
}

export interface ImportExportData {
  version: string
  exportDate: string
  metadata: {
    totalHabits: number
    totalCompletions: number
    dateRange: {
      start: string
      end: string
    }
  }
  habitData: HabitData
  categories: Category[]
  tags: Tag[]
  habitMappings: HabitCategoryMapping[]
  settings?: Record<string, any>
  // For backward compatibility
  habits?: HabitWithCategory[]
}

export interface ImportExportTabProps extends BaseTabProps {
  onImport: (data: ImportExportData, mode: 'replace' | 'merge') => Promise<void>
  onExport: () => ImportExportData
  onReset: () => void
}

export interface SettingsTabProps {
  /** The currently active tab in the settings */
  activeTab: string
  /** Callback to change the active tab */
  setActiveTab: (tab: string) => void
  /** Callback to reset all application data */
  onResetData: () => void
  // Add any additional settings related props here
}