"use client"

import { useForm } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { habitSchema, type Habit } from "@/src/types"
import { logger } from "@/src/shared/lib/logger"

/**
 * Hook for controlled habit form logic
 * Follows the hook convention pattern from Modularize.md
 */
export function useHabitForm(onSubmit: (data: Habit) => void | Promise<void>) {
  const form = useForm<Habit>({
    resolver: zodResolver(habitSchema),
    defaultValues: {
      habitName: "",
      category: "",
      tags: [],
      xpValue: 10,
    },
  })

  const handleSubmit = form.handleSubmit(async (data) => {
    try {
      logger.debug("Submitting habit form", { habitName: data.habitName })
      await onSubmit(data)
      form.reset()
      logger.info("Habit form submitted successfully", { habitName: data.habitName })
    } catch (error) {
      logger.error(error as Error, { action: "habitFormSubmit", habitName: data.habitName })
      throw error
    }
  })

  return {
    form,
    handleSubmit,
    isSubmitting: form.formState.isSubmitting,
    errors: form.formState.errors,
  }
}
