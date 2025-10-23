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
  { id: "daily", name: "Daily", color: "#10b981" }, // emerald-500
  { id: "weekly", name: "Weekly", color: "#8b5cf6" }, // violet-500
  { id: "monthly", name: "Monthly", color: "#8b5cf6" }, // violet-500
  { id: "2xweek", name: "2x/Week", color: "#f59e0b" }, // amber-500
  { id: "3xweek", name: "3x/Week", color: "#ef4444" }, // red-500
  { id: "4xweek", name: "4x/Week", color: "#ec4899" }  // pink-500
]
