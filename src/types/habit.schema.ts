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

export const HabitFrequencySchema = z.object({
  period: z.enum(["daily", "weekly", "monthly"]),
  target: z.number().min(1),
})

export const HabitCategoryMappingSchema = z.object({
  habitName: z.string(),
  categoryIds: z.array(z.string()),
  primaryCategoryId: z.string().optional(),
  tags: z.array(z.string()),
  difficulty: z.number().min(1).max(10),
  baseXP: z.number().optional(),
  estimatedTime: z.number().min(1).optional(),
  frequency: HabitFrequencySchema.optional(),
})

export const HabitConfigurationSchema = z.object({
  habitName: z.string(),
  categories: z.array(z.string()),
  primaryCategoryId: z.string().optional(),
  tags: z.array(z.string()),
  difficulty: z.number().min(1).max(10),
  estimatedTime: z.number().min(1).optional(),
  frequency: HabitFrequencySchema.optional(),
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
]

export const habitSchema = z.object({
  habitName: z.string().min(1, "Habit name is required"),
  category: z.string(),
  tags: z.array(z.string()),
  xpValue: z.number().min(1, "XP value must be at least 1"),
  estimatedTime: z.number().min(1, "Must be at least 1 minute").optional(),
  frequency: HabitFrequencySchema.optional(),
})

export type Habit = z.infer<typeof habitSchema>
export const HabitNoteSchema = z.object({
  id: z.string(),
  description: z.string().min(1),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  createdAt: z.string(),
})

export type HabitNote = z.infer<typeof HabitNoteSchema>
