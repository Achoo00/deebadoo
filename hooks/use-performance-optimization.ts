"use client"

import { useState } from "react"

import { useMemo, useCallback } from "react"
import type { HabitStats } from "@/lib/types"

export function useOptimizedHabitStats(habitStats: HabitStats[], searchTerm = "") {
  return useMemo(() => {
    if (!searchTerm) return habitStats

    const lowercaseSearch = searchTerm.toLowerCase()
    return habitStats.filter((stat) => stat.habitName.toLowerCase().includes(lowercaseSearch))
  }, [habitStats, searchTerm])
}

export function usePaginatedData<T>(data: T[], itemsPerPage = 50) {
  const [currentPage, setCurrentPage] = useState(1)

  const paginatedData = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage
    const endIndex = startIndex + itemsPerPage
    return data.slice(startIndex, endIndex)
  }, [data, currentPage, itemsPerPage])

  const totalPages = Math.ceil(data.length / itemsPerPage)

  const goToPage = useCallback(
    (page: number) => {
      setCurrentPage(Math.max(1, Math.min(page, totalPages)))
    },
    [totalPages],
  )

  return {
    data: paginatedData,
    currentPage,
    totalPages,
    goToPage,
    hasNextPage: currentPage < totalPages,
    hasPrevPage: currentPage > 1,
  }
}

export function useDataCache<T>(key: string, data: T, ttl: number = 5 * 60 * 1000) {
  const cacheKey = `habit-tracker-cache-${key}`

  const getCachedData = useCallback((): T | null => {
    try {
      const cached = localStorage.getItem(cacheKey)
      if (!cached) return null

      const { data: cachedData, timestamp } = JSON.parse(cached)
      if (Date.now() - timestamp > ttl) {
        localStorage.removeItem(cacheKey)
        return null
      }

      return cachedData
    } catch {
      return null
    }
  }, [cacheKey, ttl])

  const setCachedData = useCallback(
    (data: T) => {
      try {
        localStorage.setItem(
          cacheKey,
          JSON.stringify({
            data,
            timestamp: Date.now(),
          }),
        )
      } catch {
        // Handle storage quota exceeded
      }
    },
    [cacheKey],
  )

  return { getCachedData, setCachedData }
}
