import type { Category, Tag } from "./types"

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: "health-fitness",
    name: "Health & Fitness",
    color: "#10b981", // emerald-500
    icon: "💪",
    description: "Physical health, exercise, and wellness habits",
  },
  {
    id: "learning-growth",
    name: "Learning & Growth",
    color: "#3b82f6", // blue-500
    icon: "📚",
    description: "Education, skill development, and personal growth",
  },
  {
    id: "mindfulness-mental",
    name: "Mindfulness & Mental Health",
    color: "#8b5cf6", // violet-500
    icon: "🧘",
    description: "Meditation, mental health, and mindfulness practices",
  },
  {
    id: "productivity-work",
    name: "Productivity & Work",
    color: "#f59e0b", // amber-500
    icon: "💼",
    description: "Work habits, productivity, and professional development",
  },
  {
    id: "relationships-social",
    name: "Relationships & Social",
    color: "#ec4899", // pink-500
    icon: "👥",
    description: "Social connections, family time, and relationship building",
  },
  {
    id: "creativity-hobbies",
    name: "Creativity & Hobbies",
    color: "#f97316", // orange-500
    icon: "🎨",
    description: "Creative pursuits, hobbies, and artistic activities",
  },
  {
    id: "self-care",
    name: "Self Care",
    color: "#06b6d4", // cyan-500
    icon: "🌸",
    description: "Personal care, relaxation, and self-nurturing activities",
  },
]

export const DEFAULT_TAGS: Tag[] = [
  { id: "morning", name: "Morning", color: "#fbbf24" }, // amber-400
  { id: "evening", name: "Evening", color: "#6366f1" }, // indigo-500
  { id: "daily", name: "Daily", color: "#10b981" }, // emerald-500
  { id: "weekly", name: "Weekly", color: "#8b5cf6" }, // violet-500
  { id: "outdoor", name: "Outdoor", color: "#059669" }, // emerald-600
  { id: "indoor", name: "Indoor", color: "#0891b2" }, // cyan-600
  { id: "quick", name: "Quick (< 15min)", color: "#f59e0b" }, // amber-500
  { id: "long", name: "Long (> 1hr)", color: "#dc2626" }, // red-600
  { id: "social", name: "Social", color: "#ec4899" }, // pink-500
  { id: "solo", name: "Solo", color: "#6b7280" }, // gray-500
]
