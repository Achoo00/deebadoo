import { useState, useMemo } from "react"
import type { HabitStats, HabitCategoryMapping, HabitXPStats } from "@/lib/types"

type SortOption = "name" | "completions" | "frequency" | "xp" | "streak" | "difficulty"
type FilterStatus = "all" | "active" | "inactive"

interface UseHabitDashboardProps {
    habitStats: HabitStats[]
    habitMappings: HabitCategoryMapping[]
    habitXPStats: HabitXPStats[]
}

export function useHabitDashboard({ habitStats, habitMappings, habitXPStats }: UseHabitDashboardProps) {
    const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set())
    const [sortBy, setSortBy] = useState<SortOption>("xp")
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
    const [filterStatus, setFilterStatus] = useState<FilterStatus>("all")
    const [filterCategory, setFilterCategory] = useState<string>("all")
    const [filterTag, setFilterTag] = useState<string>("all")
    const [searchQuery, setSearchQuery] = useState("")

    const toggleCategory = (categoryId: string) => {
        const newCollapsed = new Set(collapsedCategories)
        if (newCollapsed.has(categoryId)) {
            newCollapsed.delete(categoryId)
        } else {
            newCollapsed.add(categoryId)
        }
        setCollapsedCategories(newCollapsed)
    }

    const getHabitMapping = (habitName: string): HabitCategoryMapping => {
        return (
            habitMappings.find((m) => m.habitName === habitName) || {
                habitName,
                categoryIds: [],
                tags: [],
                difficulty: 5,
            }
        )
    }

    const getHabitXPStats = (habitName: string): HabitXPStats | undefined => {
        return habitXPStats.find((h) => h.habitName === habitName)
    }

    const getDifficultyColor = (difficulty: number) => {
        if (difficulty <= 3) return "text-green-600 dark:text-green-400"
        if (difficulty <= 6) return "text-yellow-600 dark:text-yellow-400"
        if (difficulty <= 8) return "text-orange-600 dark:text-orange-400"
        return "text-red-600 dark:text-red-400"
    }

    const getDifficultyLabel = (difficulty: number) => {
        if (difficulty <= 3) return "Easy"
        if (difficulty <= 6) return "Medium"
        if (difficulty <= 8) return "Hard"
        return "Very Hard"
    }

    // Enhanced filtering and sorting
    const filteredAndSortedHabits = useMemo(() => {
        const filtered = habitStats.filter((habit) => {
            const mapping = getHabitMapping(habit.habitName)

            // Search filter
            if (searchQuery && !habit.habitName.toLowerCase().includes(searchQuery.toLowerCase())) {
                return false
            }

            // Status filter
            if (filterStatus === "active" && habit.daysSinceLastCompletion > 7) return false
            if (filterStatus === "inactive" && habit.daysSinceLastCompletion <= 7) return false

            // Category filter
            if (filterCategory !== "all" && !mapping.categoryIds.includes(filterCategory)) return false

            // Tag filter
            if (filterTag !== "all" && !mapping.tags.includes(filterTag)) return false

            return true
        })

        // Sort habits
        filtered.sort((a, b) => {
            const mappingA = getHabitMapping(a.habitName)
            const mappingB = getHabitMapping(b.habitName)
            const xpStatsA = getHabitXPStats(a.habitName)
            const xpStatsB = getHabitXPStats(b.habitName)

            let comparison = 0

            switch (sortBy) {
                case "name":
                    comparison = a.habitName.localeCompare(b.habitName)
                    break
                case "completions":
                    comparison = a.totalCompletions - b.totalCompletions
                    break
                case "frequency":
                    comparison = a.weeklyFrequency - b.weeklyFrequency
                    break
                case "xp":
                    comparison = (xpStatsA?.totalXP || 0) - (xpStatsB?.totalXP || 0)
                    break
                case "streak":
                    comparison = (xpStatsA?.currentStreak || 0) - (xpStatsB?.currentStreak || 0)
                    break
                case "difficulty":
                    comparison = mappingA.difficulty - mappingB.difficulty
                    break
            }

            return sortOrder === "asc" ? comparison : -comparison
        })

        return filtered
    }, [
        habitStats,
        habitMappings,
        habitXPStats,
        searchQuery,
        filterStatus,
        filterCategory,
        filterTag,
        sortBy,
        sortOrder,
    ])

    // Group habits by category
    const habitsByCategory = useMemo(() => {
        const grouped = new Map<string, HabitStats[]>()
        const uncategorized: HabitStats[] = []

        filteredAndSortedHabits.forEach((habit) => {
            const mapping = getHabitMapping(habit.habitName)
            const primaryCategory = mapping.categoryIds[0]

            if (primaryCategory) {
                if (!grouped.has(primaryCategory)) {
                    grouped.set(primaryCategory, [])
                }
                grouped.get(primaryCategory)!.push(habit)
            } else {
                uncategorized.push(habit)
            }
        })

        return { grouped, uncategorized }
    }, [filteredAndSortedHabits, habitMappings])

    return {
        // State
        collapsedCategories,
        setCollapsedCategories,
        sortBy,
        setSortBy,
        sortOrder,
        setSortOrder,
        filterStatus,
        setFilterStatus,
        filterCategory,
        setFilterCategory,
        filterTag,
        setFilterTag,
        searchQuery,
        setSearchQuery,
        // Helper functions
        toggleCategory,
        getHabitMapping,
        getHabitXPStats,
        getDifficultyColor,
        getDifficultyLabel,
        // Computed values
        filteredAndSortedHabits,
        habitsByCategory,
    }
}
