/**
 * Performance utilities for bundle optimization and lazy loading
 * Implements the performance strategy from Modularize.md
 */

import { lazy, type ComponentType } from "react"

/**
 * Lazy load a component with optional prefetch on hover
 */
export function lazyWithPreload<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>) {
  const Component = lazy(factory)

  // Add preload method to component
  ;(Component as any).preload = factory

  return Component
}

/**
 * Prefetch a lazy component on hover
 */
export function prefetchOnHover(preloadFn: () => Promise<any>) {
  return {
    onMouseEnter: () => {
      preloadFn()
    },
    onFocus: () => {
      preloadFn()
    },
  }
}

/**
 * Check if code splitting is supported
 */
export function supportsCodeSplitting(): boolean {
  return typeof window !== "undefined" && "IntersectionObserver" in window
}

/**
 * Measure component render time
 */
export function measureRenderTime(componentName: string) {
  if (typeof window === "undefined" || !window.performance) return

  const startMark = `${componentName}-start`
  const endMark = `${componentName}-end`
  const measureName = `${componentName}-render`

  performance.mark(startMark)

  return () => {
    performance.mark(endMark)
    performance.measure(measureName, startMark, endMark)

    const measure = performance.getEntriesByName(measureName)[0]
    if (measure && process.env.NODE_ENV === "development") {
      console.log(`[Performance] ${componentName} rendered in ${measure.duration.toFixed(2)}ms`)
    }

    // Clean up marks
    performance.clearMarks(startMark)
    performance.clearMarks(endMark)
    performance.clearMeasures(measureName)
  }
}
