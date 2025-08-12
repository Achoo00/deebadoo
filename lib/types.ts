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
