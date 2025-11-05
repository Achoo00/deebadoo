// Data Transfer Objects for API communication
export interface HabitDTO {
  id?: string
  name: string
  category: string
  tags: string[]
  createdAt: string
  updatedAt?: string
}

export interface CompletionDTO {
  id?: string
  habitId: string
  habitName: string
  completedAt: string
  syncedAt?: string
}

export interface ExportDataDTO {
  version: string
  exportDate: string
  habits: HabitDTO[]
  completions: CompletionDTO[]
  categories: CategoryDTO[]
}

export interface CategoryDTO {
  id?: string
  name: string
  color: string
  icon?: string
}
