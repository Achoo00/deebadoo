import type { Category, Tag } from "./types"

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: "health",
    name: "Health",
    color: "#10b981", // emerald-500
    icon: "💪",
    description: "Physical and mental well-being (e.g., exercise, meditation, sleep)",
  },
  {
    id: "organization",
    name: "Organization",
    color: "#3b82f6", // blue-500
    icon: "📋",
    description: "Personal and environmental order (e.g., cleaning, planning, time management)",
  },
  {
    id: "productivity",
    name: "Productivity",
    color: "#f59e0b", // amber-500
    icon: "💼",
    description: "Task completion and efficiency (e.g., work tasks, study sessions)",
  },
  {
    id: "intelligence",
    name: "Intelligence",
    color: "#8b5cf6", // violet-500
    icon: "🧠",
    description: "Knowledge and cognitive development (e.g., reading, learning new skills)",
  },
  {
    id: "creativity",
    name: "Creativity",
    color: "#f97316", // orange-500
    icon: "🎨",
    description: "Artistic and innovative pursuits (e.g., writing, drawing, problem-solving)",
  },
  {
    id: "social",
    name: "Social",
    color: "#ec4899", // pink-500
    icon: "👥",
    description: "Interpersonal relationships and communication (e.g., socializing, networking)",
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
