// Habits feature types
export interface Habit {
  habitName: string
  category: string
  tags: string[]
  createdAt: string
}

export interface HabitCompletion {
  habitName: string
  date: string
  timestamp: number
}

export interface HabitStats {
  totalHabits: number
  completedToday: number
  currentStreak: number
  longestStreak: number
}
