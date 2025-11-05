"use client"

import type React from "react"

import { Suspense, type ComponentType } from "react"
import { Skeleton } from "@/components/ui/skeleton"

interface LazyWrapperProps {
  component: ComponentType<any>
  fallback?: React.ReactNode
  [key: string]: any
}

/**
 * Wrapper component for lazy-loaded components with suspense
 * Implements the performance strategy from Modularize.md
 */
export function LazyWrapper({ component: Component, fallback, ...props }: LazyWrapperProps) {
  const defaultFallback = (
    <div className="space-y-4 p-4">
      <Skeleton className="h-12 w-full" />
      <Skeleton className="h-64 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  )

  return (
    <Suspense fallback={fallback || defaultFallback}>
      <Component {...props} />
    </Suspense>
  )
}
