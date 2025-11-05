import { z } from "zod"

export const HabitDataSchema = z.record(z.string().regex(/^\d{4}-\d{2}-\d{2}$/), z.array(z.string()))

export const CategorySchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(50),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  icon: z.string(),
  description: z.string().optional(),
})

export const TagSchema = z.object({
  id: z.string(),
  name: z.string().min(1).max(30),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
})

export const HabitStatsSchema = z.object({
  habitName: z.string(),
  totalCompletions: z.number(),
  weeklyFrequency: z.number(),
  daysSinceLastCompletion: z.number(),
  completionsThisMonth: z.number(),
  currentStreak: z.number(),
  longestStreak: z.number(),
  lastCompleted: z.string().optional(),
  completionRate: z.number(),
})

export const HabitCategoryMappingSchema = z.object({
  habitName: z.string(),
  categoryIds: z.array(z.string()),
  primaryCategoryId: z.string().optional(),
  tags: z.array(z.string()),
  difficulty: z.number().min(1).max(10),
  baseXP: z.number().optional(),
})

export const HabitConfigurationSchema = z.object({
  habitName: z.string(),
  categories: z.array(z.string()),
  primaryCategoryId: z.string().optional(),
  tags: z.array(z.string()),
  difficulty: z.number().min(1).max(10),
  createdAt: z.string(),
  updatedAt: z.string(),
})

export type HabitData = z.infer<typeof HabitDataSchema>
export type Category = z.infer<typeof CategorySchema>
export type Tag = z.infer<typeof TagSchema>
export type HabitStats = z.infer<typeof HabitStatsSchema>
export type HabitCategoryMapping = z.infer<typeof HabitCategoryMappingSchema>
export type HabitConfiguration = z.infer<typeof HabitConfigurationSchema>

export interface HabitWithCategory extends HabitStats {
  categoryId?: string
  primaryCategoryId?: string
  tags: string[]
  difficulty?: number
  xp?: number
  level?: number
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
