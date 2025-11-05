"use client"

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"
import { habitRepository } from "@/src/data/habitRepository"
import { logger } from "@/src/shared/lib/logger"
import type { HabitData } from "@/src/types"

/**
 * React Query hook for habit data with caching and prefetching
 * Implements the data fetching & prefetching strategy from Modularize.md
 */
export function useHabitsQuery() {
  const queryClient = useQueryClient()

  // Query for fetching all habits
  const habitsQuery = useQuery({
    queryKey: ["habits"],
    queryFn: async () => {
      logger.debug("Fetching habits data")
      return await habitRepository.getAll()
    },
    staleTime: 1000 * 60 * 5, // 5 minutes
  })

  // Mutation for adding completion
  const addCompletionMutation = useMutation({
    mutationFn: async ({ habitName, date }: { habitName: string; date: string }) => {
      const currentData = queryClient.getQueryData<HabitData>(["habits"]) || {}
      return await habitRepository.addCompletion(habitName, date, currentData)
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["habits"], data)
      logger.info("Habit completion added via mutation")
    },
    onError: (error) => {
      logger.error(error as Error, { action: "addCompletionMutation" })
    },
  })

  // Mutation for removing completion
  const removeCompletionMutation = useMutation({
    mutationFn: async ({ habitName, date }: { habitName: string; date: string }) => {
      const currentData = queryClient.getQueryData<HabitData>(["habits"]) || {}
      return await habitRepository.removeCompletion(habitName, date, currentData)
    },
    onSuccess: (data) => {
      queryClient.setQueryData(["habits"], data)
      logger.info("Habit completion removed via mutation")
    },
    onError: (error) => {
      logger.error(error as Error, { action: "removeCompletionMutation" })
    },
  })

  // Prefetch function for analytics data
  const prefetchAnalytics = () => {
    queryClient.prefetchQuery({
      queryKey: ["analytics"],
      queryFn: async () => {
        logger.debug("Prefetching analytics data")
        const habits = await habitRepository.getAll()
        // Calculate analytics from habits
        return habits
      },
    })
  }

  return {
    habits: habitsQuery.data || {},
    isLoading: habitsQuery.isLoading,
    error: habitsQuery.error,
    addCompletion: addCompletionMutation.mutate,
    removeCompletion: removeCompletionMutation.mutate,
    isAddingCompletion: addCompletionMutation.isPending,
    isRemovingCompletion: removeCompletionMutation.isPending,
    prefetchAnalytics,
  }
}
