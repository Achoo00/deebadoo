import { useMemo } from "react"
import {
    analyzeDayOfWeekProductivity,
    calculateWeeklyTrends,
    analyzeHabitTrends,
    generateProductivityInsights,
    calculateExpectedVsActual,
    type PerformancePeriod,
} from "@/lib/analytics"
import type { HabitData, HabitStats, Category, CategoryXP, HabitCategoryMapping } from "@/lib/types"

interface UseAnalyticsDataProps {
    habitData: HabitData
    habitStats: HabitStats[]
    categories?: Category[]
    categoryXPStats?: CategoryXP[]
    habitMappings?: HabitCategoryMapping[]
    performancePeriod?: PerformancePeriod
}

export function useAnalyticsData({
    habitData,
    habitStats,
    categories = [],
    categoryXPStats = [],
    habitMappings = [],
    performancePeriod = "month",
}: UseAnalyticsDataProps) {
    const dayOfWeekStats = useMemo(() => analyzeDayOfWeekProductivity(habitData), [habitData])
    const weeklyTrends = useMemo(() => calculateWeeklyTrends(habitData), [habitData])
    const habitTrends = useMemo(() => analyzeHabitTrends(habitData, habitStats), [habitData, habitStats])
    const insights = useMemo(
        () => generateProductivityInsights(habitData, habitStats, dayOfWeekStats),
        [habitData, habitStats, dayOfWeekStats],
    )
    const expectedVsActual = useMemo(
        () => calculateExpectedVsActual(habitStats, performancePeriod, habitData, habitMappings),
        [habitStats, performancePeriod, habitData, habitMappings]
    )

    const radarChartData = useMemo(() => {
        if (categories.length === 0 || categoryXPStats.length === 0) return []

        const safeCategoryXPStats = [...categoryXPStats]
        const maxXP = Math.max(...safeCategoryXPStats.map((cat) => cat.totalXP), 1)

        return categories.map((category) => {
            const categoryXP = safeCategoryXPStats.find((xp) => xp.categoryId === category.id)
            const normalizedXP = categoryXP ? (categoryXP.totalXP / maxXP) * 100 : 0

            return {
                category: category.name,
                strength: normalizedXP,
                totalXP: categoryXP?.totalXP || 0,
                level: categoryXP?.level || 1,
                color: category.color,
                icon: category.icon,
            }
        })
    }, [categories, categoryXPStats])

    const xpInsights = useMemo(() => {
        if (categoryXPStats.length === 0) return null

        const safeCategoryXPStats = [...categoryXPStats]
        const totalXP = safeCategoryXPStats.reduce((sum, cat) => sum + cat.totalXP, 0)
        const strongestCategory = safeCategoryXPStats.reduce(
            (max, cat) => (cat.totalXP > max.totalXP ? cat : max),
            safeCategoryXPStats[0],
        )
        const weakestCategory = safeCategoryXPStats.reduce(
            (min, cat) => (cat.totalXP < min.totalXP ? cat : min),
            safeCategoryXPStats[0],
        )

        const averageLevel = safeCategoryXPStats.reduce((sum, cat) => sum + cat.level, 0) / safeCategoryXPStats.length
        const balanceScore =
            100 -
            ((Math.max(...safeCategoryXPStats.map((c) => c.totalXP)) -
                Math.min(...safeCategoryXPStats.map((c) => c.totalXP))) /
                Math.max(...safeCategoryXPStats.map((c) => c.totalXP))) *
            100

        return {
            totalXP,
            strongestCategory,
            weakestCategory,
            averageLevel,
            balanceScore,
        }
    }, [categoryXPStats])

    return {
        dayOfWeekStats,
        weeklyTrends,
        habitTrends,
        insights,
        expectedVsActual,
        radarChartData,
        xpInsights,
    }
}
