// Core domain types
export interface HabitData {
  [date: string]: string[] // date -> array of habit names
}

export interface HabitMapping {
  habitName: string
  category: string
  tags: string[]
}

export interface CategoryStats {
  name: string
  color: string
  totalXP: number
  level: number
  completions: number
}
